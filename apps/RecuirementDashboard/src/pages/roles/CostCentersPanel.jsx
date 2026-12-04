import { useCallback, useEffect, useState } from 'react';
import { get, post, patch, del } from '../../services/apiClient';
import { ENDPOINTS } from '../../config/api';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { IconWallet, IconFilePlus, IconEdit, IconX } from '../../components/Icons';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { refreshCostCenters } from '../../hooks/useCostCenters';
import { EmptyState } from '../../components/ui';
import DownloadExcelButton from '../../components/DownloadExcelButton';
import './../pageCss/UsersScreen.css';

const EMPTY_FORM = { name: '', isActive: true };

function errorMessage(err, fallback) {
  const msg = err?.response?.data?.message;
  return Array.isArray(msg) ? msg.join(', ') : msg || fallback;
}

// Admin-only CRUD for the cost centers a requirement can be raised for.
export default function CostCentersPanel() {
  const { toast } = useToast();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [notice, setNotice] = useState(null); // page-level error (e.g. delete blocked)

  const [modal, setModal] = useState(null); // null | { mode: 'create' | 'edit', id?, code?, requirementCount? }
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const res = await get(`${ENDPOINTS.COST_CENTERS}?includeInactive=true`);
      setItems(Array.isArray(res) ? res : res?.data || []);
    } catch (err) {
      setItems([]);
      setListError(errorMessage(err, 'Failed to load cost centers.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Reload this table and every dropdown/filter that shares the active list.
  const reloadAll = async () => {
    await Promise.all([load(), refreshCostCenters()]);
  };

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setNotice(null);
    setModal({ mode: 'create' });
  };

  const openEdit = (c) => {
    setForm({ name: c.name, isActive: Boolean(c.isActive) });
    setFormError(null);
    setNotice(null);
    setModal({
      mode: 'edit',
      id: c.id,
      code: c.code,
      requirementCount: c.requirementCount ?? 0,
    });
  };

  const closeModal = () => {
    if (saving) return;
    setModal(null);
    setFormError(null);
  };

  useEscapeKey(Boolean(modal), closeModal);

  const save = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormError('Name is required.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (modal.mode === 'create') {
        await post(ENDPOINTS.COST_CENTERS, { name });
        toast(`Cost center added: ${name}`);
      } else {
        await patch(`${ENDPOINTS.COST_CENTERS}/${modal.id}`, {
          name,
          isActive: form.isActive,
        });
        toast(`Cost center updated: ${name}`);
      }
      setModal(null);
      await reloadAll();
    } catch (err) {
      setFormError(errorMessage(err, 'Failed to save cost center.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c) => {
    const confirmed = window.confirm(
      `Delete cost center "${c.name}"?\n\nThis cannot be undone. Cost centers used by requirements cannot be deleted — mark them inactive instead.`,
    );
    if (!confirmed) return;
    setDeletingId(c.id);
    setNotice(null);
    try {
      await del(`${ENDPOINTS.COST_CENTERS}/${c.id}`);
      toast(`Cost center deleted: ${c.name}`);
      if (modal?.id === c.id) setModal(null);
      await reloadAll();
    } catch (err) {
      setNotice(errorMessage(err, 'Failed to delete cost center.'));
    } finally {
      setDeletingId(null);
    }
  };

  const activeCount = items.filter((c) => c.isActive).length;

  return (
    <div className={`usrx-screen ${isDark ? 'usrx-dark' : 'usrx-light'}`}>
      <header className="usrx-header">
        <div className="usrx-header-main">
          <span className="usrx-header-icon">
            <IconWallet />
          </span>
          <div className="usrx-heading-copy">
            <span className="usrx-eyebrow">ADMINISTRATION</span>
            <h2>Cost centers</h2>
            <p>
              Manage the companies a requirement can be raised for. Changes
              appear in Add Request, the dashboard filter and candidate lists.
            </p>
          </div>
        </div>

        <div className="usrx-header-actions">
          <div className="usrx-total">
            <strong>{activeCount}</strong>
            <span>Active</span>
          </div>
          <button type="button" className="usrx-create-btn" onClick={openCreate}>
            <IconFilePlus />
            <span>Add cost center</span>
          </button>
        </div>
      </header>

      {listError && <div className="usrx-alert usrx-alert-error">{listError}</div>}
      {notice && <div className="usrx-alert usrx-alert-error" role="alert">{notice}</div>}

      <section className="usrx-table-panel">
        <div className="usrx-table-heading">
          <div>
            <h3>All cost centers</h3>
            <p>{loading ? 'Loading cost centers...' : `${items.length} records`}</p>
          </div>
          <div className="usrx-filter-actions">
            {!loading && items.length > 0 && (
              <DownloadExcelButton
                filename="cost-centers"
                rows={items}
                columns={[
                  { label: 'Name', value: (c) => c.name },
                  { label: 'Code', value: (c) => c.code },
                  { label: 'Status', value: (c) => (c.isActive ? 'Active' : 'Inactive') },
                  { label: 'Requirements', value: (c) => c.requirementCount ?? 0 },
                ]}
              />
            )}
            <span className="usrx-table-count">{items.length} records</span>
          </div>
        </div>

        {loading && items.length === 0 ? (
          <div className="usrx-loading">
            <span className="usrx-spinner" />
            Loading cost centers...
          </div>
        ) : !loading && items.length === 0 ? (
          <EmptyState
            icon={IconWallet}
            title="No cost centers yet"
            description="Add your first cost center so requirements can be raised for it."
          />
        ) : (
          <div className="usrx-table-scroll">
            <table className="usrx-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Requirements</th>
                  <th className="usrx-actions-heading">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                    </td>
                    <td>
                      <span className="usrx-role-pill">{c.code}</span>
                    </td>
                    <td>
                      <span className={`usrx-status ${c.isActive ? 'is-active' : 'is-inactive'}`}>
                        <span />
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>{c.requirementCount ?? 0}</td>
                    <td>
                      <div className="usrx-row-actions">
                        <button
                          type="button"
                          className="usrx-edit-btn"
                          onClick={() => openEdit(c)}
                          title="Edit cost center"
                        >
                          <IconEdit />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="usrx-delete-btn"
                          disabled={deletingId === c.id}
                          onClick={() => remove(c)}
                          title={
                            c.requirementCount > 0
                              ? `In use by ${c.requirementCount} requirement(s) — mark inactive instead`
                              : 'Delete cost center'
                          }
                        >
                          {deletingId === c.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal && (
        <div className="usrx-modal-overlay" onClick={closeModal} role="presentation">
          <section
            className="usrx-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="usrx-cc-title"
          >
            <header className="usrx-modal-header">
              <div className="usrx-modal-title-group">
                <span className="usrx-modal-icon">
                  {modal.mode === 'create' ? <IconFilePlus /> : <IconEdit />}
                </span>
                <div>
                  <span className="usrx-eyebrow">COST CENTER ADMINISTRATION</span>
                  <h3 id="usrx-cc-title">
                    {modal.mode === 'create' ? 'Add cost center' : 'Edit cost center'}
                  </h3>
                  <p>
                    {modal.mode === 'create'
                      ? 'A short code is generated from the name and never changes.'
                      : `Code: ${modal.code}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="usrx-modal-close"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close cost center modal"
              >
                <IconX />
              </button>
            </header>

            <form onSubmit={save}>
              <div className="usrx-modal-body">
                {formError && (
                  <div className="usrx-alert usrx-alert-error" role="alert">
                    {formError}
                  </div>
                )}

                <div className="usrx-form-grid">
                  <label className="usrx-form-field usrx-field-full">
                    <span>Name <i>*</i></span>
                    <input
                      type="text"
                      placeholder="e.g. Brickred"
                      value={form.name}
                      maxLength={80}
                      autoFocus
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </label>

                  {modal.mode === 'edit' && (
                    <label className="usrx-form-field usrx-field-full">
                      <span>Status</span>
                      <select
                        value={form.isActive ? 'active' : 'inactive'}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, isActive: e.target.value === 'active' }))
                        }
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                      <small>
                        Inactive cost centers are hidden from new requirements
                        and filters; existing requirements keep showing them.
                        {modal.requirementCount > 0 &&
                          ` Used by ${modal.requirementCount} requirement(s).`}
                      </small>
                    </label>
                  )}
                </div>
              </div>

              <footer className="usrx-modal-footer usrx-edit-footer">
                <button
                  type="button"
                  className="usrx-secondary-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="usrx-primary-btn" disabled={saving}>
                  {modal.mode === 'create' ? <IconFilePlus /> : <IconEdit />}
                  {saving ? 'Saving...' : modal.mode === 'create' ? 'Add cost center' : 'Save changes'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
