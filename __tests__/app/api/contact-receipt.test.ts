import { NextRequest } from 'next/server';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { POST } from '@/app/api/contact/route';

const { send, save, notify } = vi.hoisted(() => ({ send: vi.fn(), save: vi.fn(), notify: vi.fn() }));
vi.mock('@/lib/email', () => ({ sendEmailWithTimeout: send }));
vi.mock('@/lib/rate-limit', () => ({ checkRateLimit: () => null, RATE_LIMITS: {contact: {}} }));
vi.mock('@/lib/turnstile', () => ({ verifyTurnstileToken: async () => true }));
vi.mock('@/lib/services/contactLeadCaptureService', () => ({ persistContactLead: save }));
vi.mock('@/lib/services/notificationRecipientsService', () => ({ getRecipientsAsString: async () => 'admin@example.org' }));
vi.mock('@/lib/services/notificationService', () => ({ notifyNewLead: notify }));

function request(locale: string, contact = 'client@example.org') {
  return POST(new NextRequest('https://example.org/api/contact', {
    method: 'POST', body: JSON.stringify({ locale, name: 'Test', event: 'empresa', contact, estimatedPrice: 9876 }),
  }));
}

describe('Contact receipts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    send.mockResolvedValue(undefined);
    save.mockResolvedValue({leadId: 'lead-test'});
  });

  it.each(['ca', 'es', 'en'])('acknowledges once without committing a price or deadline in %s', async locale => {
    expect((await request(locale)).status).toBe(200);
    expect(send).toHaveBeenCalledTimes(2);
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({id: 'lead-test'}), {success: true});
    const receipt = send.mock.calls[1][0];
    expect(receipt.to).toBe('client@example.org');
    expect(receipt.from).toContain('info@orbitaevents.com');
    expect(receipt.html).not.toMatch(/9[.,]?876|2 (hours|hores|horas)/);
    expect(receipt.html).toMatch(/pendents de confirmació|pendientes de confirmación|yet to be confirmed/);
  });
  it('does not acknowledge a request lost by both storage and email', async () => {
    save.mockResolvedValueOnce({leadId: null});
    send.mockRejectedValueOnce(new Error('SMTP unavailable'));
    expect((await request('ca')).status).toBe(503);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('does not send a receipt to multiple addresses or a telephone number', async () => {
    expect((await request('ca','a@example.org,b@example.org')).status).toBe(400);
    expect(send).not.toHaveBeenCalled();
    expect((await request('ca','600000000')).status).toBe(200);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
