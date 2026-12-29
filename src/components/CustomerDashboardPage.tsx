import React, { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Lock,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Save,
  ShoppingBag,
  Trash2,
  User,
  UserCheck,
} from 'lucide-react';
import { Product, formatStorePrice } from '../data/products';
import { PlacedOrder } from './StoreModals';
import { CoinWalletState, GoldCoinEmblem } from './DailyRewardCoinsModal';
import { supabase } from '../lib/supabase';
import { updateProfile } from '../lib/supabaseService';

export interface SavedCustomerAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  email: string;
  country: string;
  city: string;
  addressLine1: string;
  postalCode: string;
}

export function CustomerDashboardPage({
  orders,
  savedProducts,
  recentlyViewedProducts,
  currency,
  user,
  coinWallet,
  onOpenDailyReward,
  onMoveSavedToCart,
  onToggleSave,
  onOpenProduct,
  onTrackOrder,
  onBackHome,
  onOpenAuth,
  onNotify,
  onRefreshOrders,
  wcOrdersNote,
}: {
  orders: PlacedOrder[];
  savedProducts: Product[];
  recentlyViewedProducts: Product[];
  currency: 'PKR' | 'USD' | 'AED';
  user?: { name: string; email: string } | null;
  coinWallet?: CoinWalletState;
  onOpenDailyReward?: () => void;
  onMoveSavedToCart: (p: Product) => void;
  onToggleSave: (p: Product) => void;
  onOpenProduct: (p: Product) => void;
  onTrackOrder: (orderId: string) => void;
  onBackHome: () => void;
  onOpenAuth?: (mode: 'login' | 'register') => void;
  onNotify: (msg: string) => void;
  onRefreshOrders?: () => Promise<void> | void;
  wcOrdersNote?: string | null;
}) {
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'addresses' | 'profile'>('orders');
  const [addresses, setAddresses] = useState<SavedCustomerAddress[]>(() => {
    try {
      const raw = localStorage.getItem('karar_matab_saved_addresses');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Profile editing state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newLabel, setNewLabel] = useState('Home');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCountry, setNewCountry] = useState('Pakistan');
  const [newCity, setNewCity] = useState('');
  const [newAddressLine, setNewAddressLine] = useState('');
  const [newPostal, setNewPostal] = useState('');

  const persistAddresses = (next: SavedCustomerAddress[]) => {
    setAddresses(next);
    try {
      localStorage.setItem('karar_matab_saved_addresses', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim() || !newCity.trim() || !newAddressLine.trim()) return;
    const entry: SavedCustomerAddress = {
      id: `addr-${Date.now()}`,
      label: newLabel.trim() || 'Home',
      fullName: newName.trim(),
      phone: newPhone.trim(),
      email: newEmail.trim(),
      country: newCountry,
      city: newCity.trim(),
      addressLine1: newAddressLine.trim(),
      postalCode: newPostal.trim(),
    };
    persistAddresses([entry, ...addresses]);
    setNewName('');
    setNewPhone('');
    setNewEmail('');
    setNewCity('');
    setNewAddressLine('');
    setNewPostal('');
    onNotify('Address saved for fast checkout!');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      if (supabase) {
        const { data } = await supabase.auth.getUser();
        if (data.user?.id) {
          await updateProfile(data.user.id, {
            fullName: profileName.trim(),
            phone: profilePhone.trim(),
          });
        }
      }
      onNotify('Profile updated successfully in Supabase!');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <main className="flex-1 bg-[#f5f7f5] dark:bg-[#0b1610] pb-10">
      <div className="bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] text-white py-6">
        <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-[#facc15]" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-xl sm:text-2xl">
                Customer Wellness Hub
              </h1>
              <p className="text-xs text-green-100">
                {user ? `Signed in as ${user.name} (${user.email})` : 'Manage your orders, wishlist remedies, and saved addresses.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!user && onOpenAuth && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="px-3.5 py-2 rounded-lg bg-[#1db344] hover:bg-[#189b39] text-white text-xs font-bold cursor-pointer"
                >
                  Sign Up
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onBackHome}
              className="px-3.5 py-2 rounded-lg bg-[#dcb555] text-[#142611] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Continue Shopping</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#102017] border-b border-gray-200 dark:border-emerald-900 sticky top-0 z-20 shadow-2xs">
        <div className="max-w-[980px] mx-auto px-4 flex flex-wrap gap-2 py-2.5">
          {[
            { id: 'orders' as const, label: `My Orders (${orders.length})`, icon: <Package className="w-4 h-4" /> },
            { id: 'wishlist' as const, label: `Wishlist (${savedProducts.length})`, icon: <Bookmark className="w-4 h-4" /> },
            { id: 'addresses' as const, label: `Saved Addresses (${addresses.length})`, icon: <MapPin className="w-4 h-4" /> },
            { id: 'profile' as const, label: 'Customer Profile', icon: <User className="w-4 h-4" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-[#074d1b] text-white shadow-xs'
                  : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-emerald-950'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-[980px] mx-auto px-4 pt-6 space-y-6">
        {coinWallet && (
          <div className="bg-gradient-to-r from-[#fefce8] via-white to-[#f4fbf4] dark:from-[#13241b] dark:via-[#0e1b14] dark:to-[#1a2914] rounded-2xl border border-amber-300/80 dark:border-amber-700/60 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3.5 min-w-0">
              <GoldCoinEmblem className="w-11 h-11 shrink-0 drop-shadow-xs" />
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Karar Coins Wallet · Day {Math.max(1, coinWallet.streakDay || coinWallet.nextStreakDay)}/7 Streak
                </p>
                <p className="font-display font-black text-2xl text-[#054223] dark:text-white tabular-nums">
                  {coinWallet.coins.toLocaleString()}{' '}
                  <span className="text-sm font-bold text-amber-700 dark:text-amber-300">Coins</span>
                </p>
              </div>
            </div>
            {onOpenDailyReward && (
              <button
                type="button"
                onClick={onOpenDailyReward}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#054223] via-[#074d1b] to-[#16a34a] hover:brightness-110 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer transition-all"
              >
                <GoldCoinEmblem className="w-4 h-4 shrink-0" />
                <span>{coinWallet.claimedToday ? 'View Coin Vault' : `Claim Daily +${coinWallet.nextRewardAmount} Coins`}</span>
              </button>
            )}
          </div>
        )}

        {/* TAB 1: ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-3">
            {onRefreshOrders && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                {wcOrdersNote ? (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">{wcOrdersNote}</p>
                ) : (
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    Showing real WooCommerce order history &amp; live status.
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void onRefreshOrders()}
                  className="px-3 py-1 rounded-md border border-[#074d1b] dark:border-emerald-700 text-[#074d1b] dark:text-[#facc15] text-[11px] font-bold cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950"
                >
                  Refresh Orders
                </button>
              </div>
            )}
            {orders.length === 0 ? (
              <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-8 text-center space-y-3">
                <ShoppingBag className="w-10 h-10 text-[#074d1b] dark:text-[#facc15] mx-auto" />
                <p className="text-sm font-bold text-gray-900 dark:text-white">No orders placed yet</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Add pure Unani herbal formulations to your basket to place your first order.
                </p>
              </div>
            ) : (
              orders.map((ord) => {
                const statusLower = String(ord.status || '').toLowerCase();
                const badgeClass =
                  statusLower === 'completed' || statusLower === 'delivered'
                    ? 'bg-emerald-100 text-emerald-800'
                    : statusLower === 'cancelled' || statusLower === 'failed' || statusLower === 'refunded'
                    ? 'bg-red-100 text-red-700'
                    : statusLower === 'pending payment' || statusLower === 'on hold'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-[#eef8eb] text-[#074d1b]';
                return (
                  <div
                    key={ord.orderId}
                    className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-[#054223] dark:text-emerald-300 tabular-nums">
                          #{ord.orderId}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeClass}`}>
                          {ord.status}
                        </span>
                        {ord.source === 'woocommerce' && (
                          <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                            WooCommerce
                          </span>
                        )}
                      </div>
                      <p className="text-gray-700 dark:text-gray-300">
                        {ord.customerName} · {ord.city}
                        {ord.paymentMethod ? ` · ${ord.paymentMethod}` : ''}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ord.items.map((i) => `${i.name} x${i.quantity}`).join(', ')}
                      </p>
                      {ord.trackingNumber && (
                        <p className="text-[11px] font-semibold text-[#074d1b] dark:text-emerald-300">
                          Tracking: {ord.trackingNumber}
                          {ord.courierPartner ? ` (${ord.courierPartner})` : ''}
                        </p>
                      )}
                    </div>
                    <div className="text-right space-y-1.5">
                      <p className="font-extrabold text-sm text-[#054223] dark:text-white tabular-nums">
                        {formatStorePrice(ord.total, currency)}
                      </p>
                      <div className="flex items-center justify-end gap-2">
                        {ord.paymentRedirectUrl && statusLower === 'pending payment' && (
                          <a
                            href={ord.paymentRedirectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1 rounded-md bg-[#dcb555] text-[#142611] text-[11px] font-bold"
                          >
                            Pay Now
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onTrackOrder(ord.orderId)}
                          className="px-3 py-1 rounded-md border border-[#074d1b] dark:border-emerald-700 text-[#074d1b] dark:text-[#facc15] text-[11px] font-bold cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950"
                        >
                          Live Tracking
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: WISHLIST */}
        {tab === 'wishlist' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {savedProducts.length === 0 ? (
              <div className="sm:col-span-3 bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-8 text-center text-xs text-gray-500">
                Your wishlist is empty. Tap the bookmark icon on any product to save it here.
              </div>
            ) : (
              savedProducts.map((p) => (
                <div
                  key={p.id}
                  className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-4 flex flex-col justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProduct(p)}
                    className="flex items-center gap-3 text-left cursor-pointer"
                  >
                    <img src={p.image} alt={p.name} className="w-14 h-14 object-contain rounded border border-gray-100 bg-white p-1" />
                    <div>
                      <p className="font-bold text-xs text-gray-900 dark:text-white">{p.name}</p>
                      <p className="text-xs font-extrabold text-[#054223] dark:text-emerald-300 mt-0.5 tabular-nums">
                        {formatStorePrice(p.price, currency)}
                      </p>
                    </div>
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onMoveSavedToCart(p)}
                      className="flex-1 py-1.5 rounded bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold cursor-pointer"
                    >
                      Move to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSave(p)}
                      className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-emerald-800 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: ADDRESSES */}
        {tab === 'addresses' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddAddress}
              className="md:col-span-5 bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-5 space-y-3 text-xs"
            >
              <h2 className="font-display font-extrabold text-sm text-[#054223] dark:text-[#facc15] flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Add Saved Address</span>
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Label (Home, Office)"
                  className="px-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
                />
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full Name *"
                  className="px-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Phone *"
                  className="px-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
                />
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="px-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <input
                  value={newCountry}
                  onChange={(e) => setNewCountry(e.target.value)}
                  placeholder="Country"
                  className="px-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
                />
                <input
                  required
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="City *"
                  className="px-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
                />
                <input
                  value={newPostal}
                  onChange={(e) => setNewPostal(e.target.value)}
                  placeholder="Postal Code"
                  className="px-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
                />
              </div>
              <input
                required
                value={newAddressLine}
                onChange={(e) => setNewAddressLine(e.target.value)}
                placeholder="Complete Street & House Address *"
                className="w-full px-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
              />
              <button
                type="submit"
                className="btn-sheen w-full py-2.5 rounded-lg bg-[#074d1b] text-white font-bold cursor-pointer"
              >
                Save Address
              </button>
            </form>

            <div className="md:col-span-7 space-y-3">
              {addresses.length === 0 ? (
                <div className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-8 text-center text-xs text-gray-500">
                  No saved addresses yet. Save one to auto-fill Checkout in one click.
                </div>
              ) : (
                addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-4 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded bg-[#eef8eb] text-[#074d1b] font-bold text-[10px]">
                        {addr.label}
                      </span>
                      <p className="font-bold text-gray-900 dark:text-white">
                        {addr.fullName} · {addr.phone}
                      </p>
                      <p className="text-gray-600 dark:text-gray-300">
                        {addr.addressLine1}, {addr.city} {addr.postalCode}, {addr.country}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => persistAddresses(addresses.filter((a) => a.id !== addr.id))}
                      className="p-1.5 rounded text-red-500 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: CUSTOMER PROFILE */}
        {tab === 'profile' && (
          <div className="max-w-xl mx-auto bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-6 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-emerald-900">
              <div className="w-12 h-12 rounded-full bg-[#eef8eb] text-[#074d1b] flex items-center justify-center font-extrabold text-lg">
                {user?.name ? user.name[0].toUpperCase() : 'C'}
              </div>
              <div>
                <h3 className="font-display font-extrabold text-base text-gray-900 dark:text-white">
                  {user?.name || 'Customer Account'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">{user?.email || 'Registered via Supabase Auth'}</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full pl-9 pr-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    disabled
                    value={user?.email || ''}
                    className="w-full pl-9 pr-3 py-2 border rounded-lg bg-gray-50 dark:bg-emerald-950/30 text-gray-500 cursor-not-allowed"
                  />
                </div>
                <p className="text-[10px] text-gray-400 mt-0.5">Email is verified via Supabase Authentication</p>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">WhatsApp / Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    placeholder="e.g. 03001234567"
                    className="w-full pl-9 pr-3 py-2 border rounded-lg dark:bg-[#0b1610] dark:border-emerald-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full py-2.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingProfile ? 'Updating Profile...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Recently Viewed Quick Strip */}
        {recentlyViewedProducts.length > 0 && (
          <div className="pt-4 border-t border-gray-200 dark:border-emerald-900">
            <h2 className="font-display font-bold text-sm text-gray-800 dark:text-gray-200 mb-3">
              Recently Viewed Remedies
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {recentlyViewedProducts.slice(0, 4).map((p) => (
                <button
                  key={`cust-rv-${p.id}`}
                  type="button"
                  onClick={() => onOpenProduct(p)}
                  className="bg-white dark:bg-[#13241b] rounded-xl border border-gray-200 dark:border-emerald-900 p-2.5 flex items-center gap-2.5 text-left cursor-pointer hover:border-[#074d1b]"
                >
                  <img src={p.image} alt={p.name} className="w-10 h-10 object-contain shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{p.name}</p>
                    <p className="text-[11px] font-extrabold text-[#054223] dark:text-emerald-300 tabular-nums">
                      {formatStorePrice(p.price, currency)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
