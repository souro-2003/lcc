export type CourseType = "CLASSROOM" | "ONLINE" | "SELF_PACED";

export type Course = {
  id: string;
  // Admin only: how many candidates picked each date
  dateCounts?: Record<string, { paid: number; unpaid: number }>;
  // ONE: candidate picks one date. MANY: one or more. ALL: every date, nothing to pick.
  dateMode?: string;
  title: string;
  slug: string;
  type: CourseType;
  category: string;
  summary: string;
  description: string;
  pricePence: number;
  wasPricePence?: number;
  seoTitle?: string;
  seoDescription?: string;
  formType?: string;
  trainingPence?: number;
  faqs?: string;
  updatedAt?: string;
  allowPartial: boolean;
  depositPence: number;
  duration: string;
  location: string;
  dates: string;
  details: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
  _count?: { bookings: number };
  // Admin list only: bookings with money taken
  paidBookings?: number;
};

export type Booking = {
  id: string;
  ref: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredDate: string;
  cardType: string;
  payOption: string;
  couponCode: string;
  subtotalPence: number;
  discountPence: number;
  totalPence: number;
  amountPaidPence: number;
  status: string;
  marketingOk: boolean;
  contacted: boolean;
  adminNotes: string;
  createdAt: string;
  acceptedTerms?: boolean;
  formData?: Record<string, unknown>;
  trainingPence?: number;
  emailedAt?: string | null;
  course: { title: string; slug: string; type?: string; location?: string; duration?: string; formType?: string; pricePence?: number };
  payments?: PaymentRow[];
};

export type PaymentRow = {
  id: string;
  method: string;
  status: string;
  amountPence: number;
  paidPence: number;
  checkoutId: string;
  transactionCode?: string;
  note: string;
  createdAt: string;
  paidAt: string | null;
};

export type BookingSummary = {
  id: string;
  ref: string;
  firstName: string;
  status: string;
  preferredDate: string;
  totalPence: number;
  amountPaidPence: number;
  course: { title: string; slug: string };
  // Latest SumUp attempt: CREATING, PENDING, PAID, FAILED, EXPIRED, CANCELLED, or null
  payment?: string | null;
};

export type CscsCard = {
  id: string;
  slug: string;
  title: string;
  cardGroup: string;
  colour: string;
  bandLabel: string;
  validity: string;
  summary: string;
  body: string;
  requirements: string;
  applyCourseSlug: string;
  isActive: boolean;
  sortOrder: number;
};

export type Coupon = {
  id: string;
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  showInHeader: boolean;
};

export type ContentPage = {
  id: string;
  slug: string;
  title: string;
  body: string;
  showInFooter: boolean;
  showAtBooking: boolean;
  updatedAt: string;
};

export type Promo = { code: string; type: "PERCENT" | "FIXED"; value: number } | null;

export type PageLink = { id: string; slug: string; title: string; showInFooter: boolean; showAtBooking: boolean };

export type Slide = {
  id: string;
  kicker: string;
  title: string;
  text: string;
  buttonText: string;
  buttonLink: string;
  image: string;
  showQuickButtons: boolean;
  isActive?: boolean;
  sortOrder?: number;
};

export type SspRegistration = {
  id: string;
  ref: string;
  courseId: string;
  courseTitle: string;
  deliveryMethod: "CLASSROOM" | "REMOTE";
  firstName: string;
  middleName: string;
  lastName: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  county: string;
  postcode: string;
  country: string;
  publication: "ELECTRONIC" | "PHYSICAL";
  status: string;
  contacted: boolean;
  adminNotes: string;
  createdAt: string;
  answers?: Record<string, unknown>;
  schemaVersion?: string;
  declarationAccepted?: boolean;
  declarationVersion?: string;
  declarationText?: string;
  declaredAt?: string | null;
  batch?: string;
  deletedAt?: string | null;
  documents?: { id: string; kind: string; filename: string; mimeType: string; size: number; createdAt: string }[];
  audit?: { id: string; action: string; detail: string; createdAt: string }[];
  _count?: { documents: number };
};

export type BookingDoc = { id: string; kind: string; filename: string; size: number; createdAt: string };
