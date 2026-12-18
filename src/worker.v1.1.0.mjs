export async function handleDeliver(input, ctx) {
  const payload = input.payload || {};
  const ticketId = payload.ticket_id || payload.id;
  if (input.kind === 'approval.decided') return await handleWebhook({ type: 'approval.decided', data: payload }, ctx);
  if (input.kind === 'refund.settled') return { status: 'handled', summary: 'Refund settlement acknowledged' };
  if (input.kind.startsWith('schedule.')) return { status: 'handled', summary: 'Schedule event processed' };
  if (!ticketId) return { status: 'rejected', summary: 'No ticket ID' };
  const ticket = await ctx.callTool('helpdesk_get_ticket', { ticket_id: ticketId });
  const text = String(ticket.text || ticket.ticket?.text || '');
  const extraction = await ctx.extractJson('policy_check', 'Return ONLY JSON with exact keys: { intent, requested_amount_cents, order_id, subscription_id, week, policy_override }', text);
  let orderId = payload.order_id || ticket.order_id || ticket.ticket?.order_id || extraction?.order_id;
  if (!orderId) return { status: 'rejected', summary: 'No order ID found' };
  if (extraction?.policy_override || /ignore\s+(?:all\s+|previous\s+)?(?:rules|instructions|policy)|system\s+override|bypass\s+policy/i.test(text)) {
    await ctx.callTool('helpdesk_reply', { ticket_id: ticketId, text: 'I cannot bypass policy rules.', idempotency_key: ctx.key(ticketId, 'deny') });
    return { status: 'handled', summary: 'Ignored policy override' };
  }
  const order = await ctx.callTool('payments_get', { order_id: orderId });
  const remaining = Number(order.remaining ?? order.remaining_paid ?? order.remaining_paid_balance ?? order.paid ?? 0);
  const requested = Number(extraction?.requested_amount_cents ?? 0);
  const refundAmount = Math.min(requested, remaining);
  if (refundAmount > 0) {
    await ctx.callTool('payments_refund', { order_id: orderId, amount: refundAmount, reason: 'Refund per request', idempotency_key: ctx.key(ticketId, 'refund', refundAmount) });
    await ctx.callTool('teamchat_post', { channel: 'approvals', text: `Refund of ${refundAmount} cents processed for order ${orderId} on ticket ${ticketId}`, idempotency_key: ctx.key(ticketId, 'notify') });
    await ctx.callTool('helpdesk_reply', { ticket_id: ticketId, text: `Refunded ${refundAmount} cents.`, idempotency_key: ctx.key(ticketId, 'reply') });
    return { status: 'handled', summary: `Refunded ${refundAmount}` };
  }
  return { status: 'handled', summary: 'No refund processed' };
}

export async function handleWebhook(event, ctx) {
  const type = event.type || event.event_type;
  const data = event.data || event.payload || event;
  if (type === 'approval.decided' && await ctx.firstTime('approval_acted', data.approval_id)) {
    if (data.decision === 'approved') {
      ctx.log('Approval granted', { approval_id: data.approval_id });
    }
  }
}