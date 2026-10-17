// app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { SubscriptionGuard } from './auth/guards/subscription.guard';
import { CategoriesModule } from './categories/categories.module';
import { OFFLINE, dataDir, sqlJsLocateFile } from './common/offline';
import { CustomersModule } from './customers/customers.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ExpensesModule } from './expenses/expenses.module';
import { ImagekitModule } from './imagekit/imagekit.module';
import { InvoicesModule } from './invoices/invoices.module';
import { KhataTransactionsModule } from './khata-transactions/khata-transactions.module';
import { LicenseGuard } from './license/license.guard';
import { LicenseModule } from './license/license.module';
import { MedicineBatchesModule } from './medicine-batches/medicine-batches.module';
import { PrescriptionsModule } from './prescriptions/prescriptions.module';
import { SupplierReturnsModule } from './supplier-returns/supplier-returns.module';
import { PaymentModule } from './payment/payment.module';
import { ProductsModule } from './products/products.module';
import { PurchasesModule } from './purchases/purchases.module';
import { SalesModule } from './sales/sales.module';
import { Shop } from './shops/entities';
import { ShopsModule } from './shops/shops.module';
import { StockMovementsModule } from './stock-movements/stock-movements.module';
import { UsersModule } from './users/users.module';
import { StaffModule } from './staff/staff.module';
import { AuditLogModule } from './audit-log/audit-log.module';
import { AuditInterceptor } from './audit-log/audit-log.interceptor';
import { BackupModule } from './backup/backup.module';
import { PosSessionsModule } from './pos-sessions/pos-sessions.module';
import { ScanGateway } from './scan/scan.gateway';
import { ScanModule } from './scan/scan.module';
import { AdminModule } from './admin/admin.module';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      // Offline .exe → local SQLite file; online → Postgres.
      // Transactions use DataSource.transaction (works on both drivers).
      // Offline .exe → local file DB (pure-WASM sqljs: zero native modules,
      // so packaging needs no compiler toolchain on any machine).
      useFactory: (configService: ConfigService) =>
        OFFLINE
          ? {
              type: 'sqljs',
              location: join(dataDir(), 'sajilo-pharmacy.db'),
              autoSave: true,
              autoSaveBatchSize: 500,
              sqlJsConfig: { locateFile: sqlJsLocateFile },
              autoLoadEntities: true,
              synchronize: true,
            }
          : {
              type: 'postgres',
              url: configService.getOrThrow<string>('DATABASE_URL'),
              autoLoadEntities: true,
              synchronize: true,
            },
    }),

    AuthModule,
    ShopsModule,
    UsersModule,
    ProductsModule,
    CustomersModule,
    SalesModule,
    PurchasesModule,
    ExpensesModule,
    ImagekitModule,
    KhataTransactionsModule,
    MedicineBatchesModule,
    PrescriptionsModule,
    SupplierReturnsModule,
    StockMovementsModule,
    DashboardModule,
    InvoicesModule,
    CategoriesModule,
    // Offline .exe: no Khalti (the lifetime licence replaces it).
    // PaymentModule needs KHALTI_* env vars, which the .exe has no .env for.
    ...(OFFLINE ? [] : [PaymentModule]),
    LicenseModule,
    TypeOrmModule.forFeature([Shop]),
    PosSessionsModule,
    ScanModule,
    StaffModule,
    AuditLogModule,
    AdminModule,
    BackupModule,
    // Offline .exe: serve the built React app + local uploads from disk.
    ...(OFFLINE
      ? [
          ServeStaticModule.forRoot({
            rootPath: process.env.OFFLINE_CLIENT_DIR || join(__dirname, '..', 'client'),
            // ServeStatic parses these with path-to-regexp v8: '*' is invalid
            // (threw a 500 on unknown /api routes) — '{*api}' is the wildcard.
            // /uploads must be excluded too: this module also registers a
            // catch-all GET * that sends index.html, which was swallowing the
            // uploaded medicine/prescription images before they could be served.
            exclude: ['/api/{*api}', '/uploads/{*uploads}'],
          }),
          ServeStaticModule.forRoot({
            rootPath: join(dataDir(), 'uploads'),
            serveRoot: '/uploads',
          }),
        ]
      : []),
  ],
  controllers: [AppController],
  providers: [AppService
    ,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    // Offline .exe → lifetime license check; online → subscription check.
    { provide: APP_GUARD, useClass: OFFLINE ? LicenseGuard : SubscriptionGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    // ScanGateway,
  ],
})
export class AppModule { }
