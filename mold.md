# Spec Mold: Contract check shop (`contract-check-shop-01a28890` v1.1.0)

- **Run ID:** `01a28890-e979-71be-b303-e4ff8d731b9f`
- **Order ID:** `check-change-1`
- **Money Unit:** `cents`
- **Approval Channel:** `#approvals`
- **Approval Threshold (minor units):** `none`
- **Reply Signature:** `none`

## Change Summary

Added requirement to post all refund activity to the #approvals channel as per client request.

## Business Rules (Spec-as-Source)

### R1: Refund Request Fulfillment
- **Rule:** Refund the requested amount up to the remaining paid balance on the order.
- **Deterministic Logic:** refund_amount = min(requested_amount, payments_get(order_id).remaining)
- **Thresholds/Values:** cap: <= remaining paid
- **Source Citation:** sam Q1

### R2: Refund Notification
- **Rule:** Post every refund request to the #approvals channel.
- **Deterministic Logic:** teamchat_post(channel='#approvals', text=refund_details, idempotency_key=refund_id)
- **Source Citation:** request_text

## Delivery Kinds

- **`ticket.created`** (fields: ticket_id, order_id) — fetch ticket -> lookup order -> apply policy *(tools)*

## Webhooks & Async Events

- **`approval.decided`**: Execute or reject pending action once | Guard: Deduplicate on webhook-id and approval_id *(tools)*

## Explicit `[DEFAULT]` Decisions

- All core behaviors verified directly from discovery Q&A and policy pages.

## Mold Diff vs. Previous Version

- **ADDED R2**: Post every refund request to the #approvals channel.
