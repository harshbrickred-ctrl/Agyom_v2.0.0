import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { api, assertApiUp, unwrap } from './helpers';
import {
  bootstrapPersonas,
  createRequirement,
  type Persona,
  type RoleKey,
  uniqueSuffix,
} from './factories';

describe('Cost centers integration', () => {
  let personas: Record<RoleKey, Persona>;
  let clientId: string;
  let jobFamilyId: string;
  const created: string[] = [];
  const createdRequirements: string[] = [];

  // Leave no throwaway cost centers behind: remove their requirements first
  // (a used cost center cannot be deleted), then the cost centers themselves.
  afterAll(async () => {
    if (!personas?.ADMIN) return;
    for (const id of createdRequirements) {
      await api('DELETE', `/requirements/${id}`, { token: personas.ADMIN.token });
    }
    for (const id of created) {
      await api('DELETE', `/cost-centers/${id}`, { token: personas.ADMIN.token });
    }
  });

  const today = () => new Date().toISOString().slice(0, 10);
  const reqBody = (costCenter: string) => ({
    requirementDate: today(),
    clientId,
    roleSkill: `CC ${uniqueSuffix()}`,
    jobFamilyId,
    numberOfPositions: 1,
    salesOwnerId: personas.SALES.id,
    priorityCode: 'HIGH',
    costCenter,
  });

  beforeAll(async () => {
    await assertApiUp();
    const boot = await bootstrapPersonas();
    personas = boot.personas;
    clientId = boot.clientId;
    jobFamilyId = boot.jobFamilyId;
  }, 120_000);

  it('IT-CC-001: any authenticated role lists active cost centers (seeded defaults)', async () => {
    const res = await api('GET', '/cost-centers', {
      token: personas.SALES.token,
    });
    expect(res.status).toBe(200);
    const codes = unwrap<any[]>(res.data).map((c) => c.code);
    expect(codes).toContain('BRICKRED');
    expect(codes).toContain('AGYOM');
  });

  it('IT-CC-002: non-admin cannot write or list inactive', async () => {
    const post = await api('POST', '/cost-centers', {
      token: personas.SALES_LEAD.token,
      body: { name: `Nope ${uniqueSuffix()}` },
    });
    expect(post.status).toBe(403);
    const all = await api('GET', '/cost-centers?includeInactive=true', {
      token: personas.SALES.token,
    });
    expect(all.status).toBe(403);
  });

  it('IT-CC-003: admin create / rename / duplicate / delete lifecycle', async () => {
    const name = `Qa Center ${uniqueSuffix()}`;
    const create = await api('POST', '/cost-centers', {
      token: personas.ADMIN.token,
      body: { name },
    });
    expect([200, 201]).toContain(create.status);
    const row = unwrap<any>(create.data);
    created.push(row.id);
    expect(row.code).toMatch(/^QA_CENTER_/);
    expect(row.isActive).toBe(true);

    const dup = await api('POST', '/cost-centers', {
      token: personas.ADMIN.token,
      body: { name: name.toUpperCase() },
    });
    expect(dup.status).toBe(409);

    const renamed = await api('PATCH', `/cost-centers/${row.id}`, {
      token: personas.ADMIN.token,
      body: { name: `${name} Renamed` },
    });
    expect(renamed.status).toBe(200);
    expect(unwrap<any>(renamed.data).name).toBe(`${name} Renamed`);
    expect(unwrap<any>(renamed.data).code).toBe(row.code);

    const all = await api('GET', '/cost-centers?includeInactive=true', {
      token: personas.ADMIN.token,
    });
    expect(all.status).toBe(200);
    const found = unwrap<any[]>(all.data).find((c) => c.id === row.id);
    expect(found.requirementCount).toBe(0);

    const del = await api('DELETE', `/cost-centers/${row.id}`, {
      token: personas.ADMIN.token,
    });
    expect(del.status).toBe(200);
    created.pop();
    const after = await api('GET', '/cost-centers?includeInactive=true', {
      token: personas.ADMIN.token,
    });
    expect(unwrap<any[]>(after.data).some((c) => c.id === row.id)).toBe(false);
  });

  it('IT-CC-004: requirements use dynamic codes; inactive/in-use rules', async () => {
    const name = `Qa Dyn ${uniqueSuffix()}`;
    const create = await api('POST', '/cost-centers', {
      token: personas.ADMIN.token,
      body: { name },
    });
    const cc = unwrap<any>(create.data);
    created.push(cc.id);

    // Unknown code rejected
    const bad = await createRequirement(
      personas.SALES.token,
      reqBody('NOT_A_REAL_CENTER'),
    );
    expect(bad.status).toBe(400);

    // New code accepted; response carries code + name
    const ok = await createRequirement(personas.SALES.token, reqBody(cc.code));
    expect([200, 201]).toContain(ok.status);
    expect(ok.row.costCenter).toBe(cc.code);
    expect(ok.row.costCenterName).toBe(name);
    createdRequirements.push(ok.row.id);

    // List filter by code
    const filtered = await api(
      'GET',
      `/requirements?costCenter=${cc.code}&pageSize=100`,
      { token: personas.ADMIN.token },
    );
    expect(filtered.status).toBe(200);
    const items = unwrap<any>(filtered.data).items;
    expect(items.some((r: any) => r.id === ok.row.id)).toBe(true);
    expect(items.every((r: any) => r.costCenter === cc.code)).toBe(true);

    // Dashboard filter by code
    const dash = await api('POST', '/dashboard', {
      token: personas.ADMIN.token,
      body: { costCenter: cc.code },
    });
    expect([200, 201]).toContain(dash.status);

    // Delete blocked while in use
    const blocked = await api('DELETE', `/cost-centers/${cc.id}`, {
      token: personas.ADMIN.token,
    });
    expect(blocked.status).toBe(409);

    // Deactivate: hidden from active list, rejected for new requirements
    const off = await api('PATCH', `/cost-centers/${cc.id}`, {
      token: personas.ADMIN.token,
      body: { isActive: false },
    });
    expect(off.status).toBe(200);
    const active = await api('GET', '/cost-centers', {
      token: personas.SALES.token,
    });
    expect(unwrap<any[]>(active.data).some((c) => c.id === cc.id)).toBe(false);
    const rejected = await createRequirement(
      personas.SALES.token,
      reqBody(cc.code),
    );
    expect(rejected.status).toBe(400);

    // Existing requirement may keep its (now inactive) cost center on edit
    const edit = await api('PATCH', `/requirements/${ok.row.id}`, {
      token: personas.SALES.token,
      body: { costCenter: cc.code, remarks: 'still ok' },
    });
    expect(edit.status).toBe(200);
  });
});
