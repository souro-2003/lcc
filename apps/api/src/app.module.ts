import { Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";
import { AuthController } from "./auth/auth.controller";
import { AdminGuard } from "./auth/admin.guard";
import { PublicController } from "./public/public.controller";
import { BookingsController } from "./bookings/bookings.controller";
import { BookingsService } from "./bookings/bookings.service";
import { PaymentsService } from "./bookings/payments.service";
import { AdminController } from "./admin/admin.controller";
import { AdminService } from "./admin/admin.service";

@Module({
  controllers: [AuthController, PublicController, BookingsController, AdminController],
  providers: [PrismaService, AdminGuard, BookingsService, PaymentsService, AdminService],
})
export class AppModule {}
