import { getAccessToken, renewSession } from '../auth/session'
import { ApiError, request } from './http'

export { ApiError }

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await request<T>(path, init, getAccessToken())
  } catch (error) {
    const expired = error instanceof ApiError && error.status === 401
    if (!expired || !(await renewSession())) throw error
    return request<T>(path, init, getAccessToken())
  }
}

export interface PassDetail {
  serialNumber: string
  balance: number
  rewardsReady: number
  customer: { name: string; phone: string }
  program: { name: string; stampsRequired: number; rewardText: string }
  coupons: UsableCoupon[]
}

export interface UsableCoupon {
  id: string
  title: string
  details: string | null
  endsOn: string
  birthday: boolean
}

export interface PassSummary {
  serialNumber: string
  balance: number
  stampsRequired: number
  rewardsReady: number
  rewardEarned?: boolean
}

export const passesApi = {
  get: (serial: string) => api<PassDetail>(`/passes/${encodeURIComponent(serial)}`),
  stamp: (serial: string, count = 1) =>
    api<PassSummary>(`/passes/${encodeURIComponent(serial)}/stamp`, {
      method: 'POST',
      body: JSON.stringify({ count }),
    }),
  redeem: (serial: string) =>
    api<PassSummary>(`/passes/${encodeURIComponent(serial)}/redeem`, { method: 'POST' }),
  redeemCoupon: (serial: string, couponId: string) =>
    api<{ id: string; title: string }>(
      `/passes/${encodeURIComponent(serial)}/coupons/${encodeURIComponent(couponId)}/redeem`,
      { method: 'POST' },
    ),
  adjust: (serial: string, stamps: number, note: string) =>
    api<PassSummary>(`/passes/${encodeURIComponent(serial)}/adjust`, {
      method: 'POST',
      body: JSON.stringify({ stamps, note }),
    }),
}

export interface TeamMember {
  id: string
  name: string
  email: string
  role: 'OWNER' | 'CASHIER'
  active: boolean
}

export const staffApi = {
  list: () => api<TeamMember[]>('/staff'),
  create: (input: { name: string; email: string; password: string }) =>
    api<TeamMember>('/staff', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, changes: { active?: boolean; password?: string }) =>
    api<TeamMember>(`/staff/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(changes) }),
}

export const accountApi = {
  changePassword: (currentPassword: string, newPassword: string) =>
    api<void>('/auth/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
}

export interface CustomerSummary {
  id: string
  name: string
  phone: string
  lastVisitAt: string | null
  passes: { serialNumber: string; balance: number; rewardsReady: number; stampsRequired: number }[]
}

export interface CustomerList {
  total: number
  page: number
  pageSize: number
  customers: CustomerSummary[]
}

export interface Movement {
  type: 'STAMP' | 'REDEEM' | 'ADJUST'
  amount: number
  note: string | null
  at: string
  staffName: string | null
}

export interface CustomerDetail {
  id: string
  name: string
  phone: string
  email: string | null
  birthDate: string | null
  joinedAt: string
  consentAt: string
  passes: {
    serialNumber: string
    balance: number
    rewardsReady: number
    program: { name: string; stampsRequired: number; rewardText: string }
    /** Absolute links to save the card again; null while that wallet is off. */
    walletLinks: { apple: string | null; google: string | null }
    movements: Movement[]
  }[]
}

export const customersApi = {
  // A POST so a phone number typed in the search never travels in the URL.
  search: (query: string, page: number) =>
    api<CustomerList>('/customers/search', { method: 'POST', body: JSON.stringify({ query, page }) }),
  get: (id: string) => api<CustomerDetail>(`/customers/${encodeURIComponent(id)}`),
  erase: (id: string) => api<void>(`/customers/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export interface Dashboard {
  periodDays: number
  customers: { total: number; newInPeriod: number; lapsed: number }
  today: { stamps: number; rewardsRedeemed: number }
  period: { stamps: number; rewardsRedeemed: number }
  rewardsPending: number
  topCustomers: { id: string; name: string; visits: number; lastVisitAt: string }[]
  lapsedCustomers: { id: string; name: string; joinedAt: string; lastVisitAt: string | null }[]
}

export const dashboardApi = {
  get: () => api<Dashboard>('/dashboard'),
}

export type MessageAudience = 'ALL' | 'LAPSED' | 'ONE_STAMP_LEFT'

export interface SentMessage {
  id: string
  message: string
  audience: MessageAudience
  audienceSize: number
  reached: number
  sentAt: string
}

export interface MessagesOverview {
  maxLength: number
  limits: { perDay: number; perWeek: number }
  nextAvailableAt: string | null
  audiences: { audience: MessageAudience; size: number }[]
  history: SentMessage[]
}

export const notificationsApi = {
  get: () => api<MessagesOverview>('/notifications'),
  send: (message: string, audience: MessageAudience) =>
    api<SentMessage>('/notifications', { method: 'POST', body: JSON.stringify({ message, audience }) }),
}

export type CouponStatus = 'SCHEDULED' | 'ACTIVE' | 'SOLD_OUT' | 'ENDED'

export interface Coupon {
  id: string
  title: string
  details: string | null
  startsOn: string
  endsOn: string
  maxUses: number | null
  uses: number
  status: CouponStatus
}

export interface CouponsOverview {
  maxTitleLength: number
  maxDetailsLength: number
  maxUses: number
  today: string
  latestEnd: string
  coupons: Coupon[]
}

export interface NewCoupon {
  title: string
  details?: string
  startsOn: string
  endsOn: string
  maxUses?: number
}

export interface BirthdayGift {
  active: boolean
  title: string | null
  details: string | null
  validDays: number
  minDaysJoined: number
  greetingHour: number
  customers: number
  withBirthday: number
  lastYear: { given: number; used: number }
}

export interface BirthdayGiftChanges {
  active: boolean
  title: string
  details?: string
}

export const couponsApi = {
  get: () => api<CouponsOverview>('/coupons'),
  create: (coupon: NewCoupon) => api<Coupon>('/coupons', { method: 'POST', body: JSON.stringify(coupon) }),
  end: (id: string) => api<void>(`/coupons/${encodeURIComponent(id)}/end`, { method: 'POST' }),
  birthday: () => api<BirthdayGift>('/coupons/birthday'),
  setBirthday: (changes: BirthdayGiftChanges) =>
    api<BirthdayGift>('/coupons/birthday', { method: 'PUT', body: JSON.stringify(changes) }),
}

export interface BrandColors {
  background: string
  foreground: string
  label: string
}

export interface CardView {
  business: { name: string; slug: string }
  program: { name: string; stampsRequired: number; rewardText: string }
  colors: BrandColors
  logoUrl: string | null
  joinUrl: string | null
  printable: boolean
  limits: {
    maxProgramNameLength: number
    maxRewardLength: number
    minStamps: number
    maxStamps: number
    minLogoSide: number
    maxLogoBytes: number
  }
}

export interface CardChanges {
  programName?: string
  rewardText?: string
  stampsRequired?: number
  backgroundColor?: string
  foregroundColor?: string
  labelColor?: string
}

export const cardApi = {
  get: () => api<CardView>('/card'),
  update: (changes: CardChanges) => api<CardView>('/card', { method: 'PATCH', body: JSON.stringify(changes) }),
  setLogo: (file: File) => {
    const body = new FormData()
    body.append('logo', file)
    return api<CardView>('/card/logo', { method: 'PUT', body })
  },
  removeLogo: () => api<CardView>('/card/logo', { method: 'DELETE' }),
}
