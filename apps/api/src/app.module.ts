import { BookingMail } from "./mail/booking-mail";
import { GoogleRating } from "./google-rating";
import { DocumentsController } from "./bookings/documents.controller";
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
import { MediaController } from "./media/media.controller";
import { MediaService } from "./media/media.service";
import { SspController } from "./ssp/ssp.controller";
import { SspService } from "./ssp/ssp.service";
import { SspMail } from "./ssp/ssp-mail";
import { SettingsUpdate } from "./settings-update";

@Module({
  controllers: [AuthController, PublicController, BookingsController, AdminController, MediaController, SspController, DocumentsController],
  providers: [PrismaService, AdminGuard, BookingsService, PaymentsService, AdminService, MediaService, SspService, SspMail, SettingsUpdate, GoogleRating, BookingMail],
})
export class AppModule {}
