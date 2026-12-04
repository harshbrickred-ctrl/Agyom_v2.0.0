import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { MasterDataModule } from './master-data/master-data.module';
import { CostCentersModule } from './cost-centers/cost-centers.module';
import { RequirementsModule } from './requirements/requirements.module';
import { CandidatesModule } from './candidates/candidates.module';
import { OffersModule } from './offers/offers.module';
import { OnboardingModule } from './onboarding/onboarding.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AuditModule } from './audit/audit.module';
import { ImportModule } from './import/import.module';
import { IdSequenceModule } from './id-sequence/id-sequence.module';
import { MailModule } from './mail/mail.module';
import { NotificationsModule } from './notifications/notifications.module';
import { WorkModule } from './work/work.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env', '../.env'],
    }),
    PrismaModule,
    MailModule,
    IdSequenceModule,
    HealthModule,
    AuthModule,
    UsersModule,
    MasterDataModule,
    CostCentersModule,
    RequirementsModule,
    CandidatesModule,
    OffersModule,
    OnboardingModule,
    DashboardModule,
    AuditModule,
    ImportModule,
    NotificationsModule,
    WorkModule,
  ],
})
export class AppModule {}
