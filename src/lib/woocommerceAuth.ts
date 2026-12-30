export interface WcCustomerAddress {
  first_name: string;
  last_name: string;
  address_1: string;
  address_2: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  phone: string;
  email?: string;
}

export interface WcCustomerProfile {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  username: string;
  phone: string;
  billing: WcCustomerAddress;
  shipping: WcCustomerAddress;
  role: string;
  dateCreated: string;
}

export interface WcAuthResult {
  ok: boolean;
  configured?: boolean;
  code?: string;
  provider?: 'woocommerce';
  customer?: WcCustomerProfile;
  user?: { name: string; email: string };
  expiresAt?: string;
  message?: string;
  lostPasswordUrl?: string;
  error?: string;
}

const CSRF_HEADERS = {
  'X-Requested-With': 'KararMatab',
};

export async function wcCustomerLogin(
  email: string,
  password: string
): Promise<WcAuthResult> {
  try {
    const res = await fetch('/api/wc-auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...CSRF_HEADERS,
      },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as WcAuthResult | null;
    if (!res.ok || !data?.ok || !data.customer) {
      return {
        ok: false,
        configured: data?.configured,
        code: data?.code,
        error: data?.error || `Login failed (${res.status}).`,
      };
    }
    return data;
  } catch {
    return { ok: false, error: 'Unable to reach WooCommerce login service.' };
  }
}

export async function wcCustomerRegister(params: {
  name: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<WcAuthResult> {
  try {
    const res = await fetch('/api/wc-auth/register', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...CSRF_HEADERS,
      },
      body: JSON.stringify({
        name: params.name.trim(),
        email: params.email.trim().toLowerCase(),
        phone: (params.phone || '').trim(),
        password: params.password,
      }),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as WcAuthResult | null;
    if (!res.ok || !data?.ok || !data.customer) {
      return {
        ok: false,
        configured: data?.configured,
        code: data?.code,
        error: data?.error || `Account creation failed (${res.status}).`,
      };
    }
    return data;
  } catch {
    return { ok: false, error: 'Unable to reach WooCommerce registration service.' };
  }
}

export async function wcCustomerForgotPassword(email: string): Promise<WcAuthResult> {
  try {
    const res = await fetch('/api/wc-auth/forgot-password', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...CSRF_HEADERS,
      },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as WcAuthResult | null;
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        configured: data?.configured,
        code: data?.code,
        lostPasswordUrl: data?.lostPasswordUrl,
        error: data?.error || 'Could not request a password reset email.',
      };
    }
    return data;
  } catch {
    return { ok: false, error: 'Unable to reach password reset service.' };
  }
}

export async function wcCustomerMe(): Promise<WcAuthResult> {
  try {
    const res = await fetch('/api/wc-auth/me', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as WcAuthResult | null;
    if (!res.ok || !data?.ok || !data.customer) {
      return {
        ok: false,
        code: data?.code || (res.status === 401 ? 'UNAUTHORIZED' : undefined),
        configured: data?.configured,
        error: data?.error || 'Not signed in.',
      };
    }
    return data;
  } catch {
    return { ok: false, error: 'Unable to verify WooCommerce session.' };
  }
}

export async function wcCustomerUpdateProfile(patch: {
  name?: string;
  phone?: string;
  address1?: string;
  address2?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
}): Promise<WcAuthResult> {
  try {
    const res = await fetch('/api/wc-auth/profile', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...CSRF_HEADERS,
      },
      body: JSON.stringify(patch),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as WcAuthResult | null;
    if (!res.ok || !data?.ok || !data.customer) {
      return {
        ok: false,
        code: data?.code || (res.status === 401 ? 'UNAUTHORIZED' : undefined),
        error: data?.error || 'Could not update WooCommerce profile.',
      };
    }
    return data;
  } catch {
    return { ok: false, error: 'Unable to update WooCommerce profile.' };
  }
}

export async function wcCustomerLogout(options?: { allDevices?: boolean }): Promise<boolean> {
  try {
    const res = await fetch('/api/wc-auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...CSRF_HEADERS,
      },
      body: JSON.stringify({ allDevices: Boolean(options?.allDevices) }),
      cache: 'no-store',
    });
    return res.ok;
  } catch {
    return false;
  }
}
