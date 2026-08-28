import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getPaymentProvider } from '@/lib/payments';
import { getShippingProvider } from '@/lib/shipping';
import { getTaxProvider } from '@/lib/tax';
import { getEmailProvider } from '@/lib/email';

export const metadata = { title: 'Admin' };

export default function AdminDashboardPage() {
  const providers = [
    ['Payments', getPaymentProvider().name, 'Real adapter: Phase 5, after underwriting gate G1'],
    ['Shipping', getShippingProvider().name, 'Flat rates + labels: Phase 6'],
    ['Tax', getTaxProvider().name, 'Michigan internal table: Phase 4/8'],
    ['Email', getEmailProvider().name, 'Resend or Postmark: Phase 7'],
  ];

  return (
    <div className="container">
      <div className="section-head">
        <span className="eyebrow">Foundation</span>
        <h1>Dashboard</h1>
        <p className="text-soft">
          Orders, revenue, and low-stock metrics appear here from Phase 2 onward.
        </p>
      </div>

      <div className="grid" style={{ '--cols-desktop': 2 }}>
        <article className="card">
          <div className="card__body">
            <h2 className="card__title">System</h2>
            <table className="spec-table">
              <tbody>
                <tr>
                  <th scope="row">Database</th>
                  <td>{isSupabaseConfigured() ? 'Supabase configured' : 'Not configured (foundation mode)'}</td>
                </tr>
                <tr>
                  <th scope="row">Checkout</th>
                  <td>{process.env.CHECKOUT_ENABLED === 'true' ? 'Enabled' : 'Disabled (Phase 4)'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>

        <article className="card">
          <div className="card__body">
            <h2 className="card__title">Providers</h2>
            <table className="spec-table">
              <tbody>
                {providers.map(([domain, adapter, note]) => (
                  <tr key={domain}>
                    <th scope="row">{domain}</th>
                    <td>
                      <span className="badge badge--soft">{adapter}</span>
                      <span className="text-soft" style={{ display: 'block', fontSize: '1.3rem' }}>
                        {note}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </div>
  );
}
