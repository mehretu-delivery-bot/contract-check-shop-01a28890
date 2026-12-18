# Spec Mold: Contract check shop (`contract-check-shop-01a28890` v1.0.0)

- **Run ID:** `01a28890-e979-71be-b303-e4ff8d731b9f`
- **Order ID:** `check-order-1`
- **Money Unit:** `cents`
- **Approval Channel:** `none`
- **Approval Threshold (minor units):** `none`
- **Reply Signature:** `none`

## Change Summary

Initial product definition for automated refund processing based on order balance.

## Business Rules (Spec-as-Source)

### R1: Refund Request Fulfillment
- **Rule:** Refund the requested amount up to the remaining paid balance on the order.
- **Deterministic Logic:** refund_amount = min(requested_amount, payments_get(order_id).remaining)
- **Thresholds/Values:** cap: <= remaining paid
- **Source Citation:** sam Q1

## Delivery Kinds

- **`ticket.created`** (fields: ticket_id, order_id) — fetch ticket -> lookup order -> apply policy *(tools)*

## Webhooks & Async Events

- **`approval.decided`**: Execute or reject pending action once | Guard: Deduplicate on webhook-id and approval_id *(tools)*

## Explicit `[DEFAULT]` Decisions

- All core behaviors verified directly from discovery Q&A and policy pages.
