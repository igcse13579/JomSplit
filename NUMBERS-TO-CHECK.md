# JomSplit prototype – numbers to check

Every figure in the prototype is invented for **Dragon One Dining** (a fictional restaurant).
This list is for the group, and especially Member 4 (financial formulas), to confirm or change.
You do **not** need to upload this file to GitHub.

**How to use it:** for each row, write ✅ (keep), or the new number. Send the list back and I will update the prototype.

---

## A. Problems I found while checking

I checked these myself. Items 1–4 were mistakes or mismatches: **✅ fixed on 8 Dec 2026.**
Items 5–7 are judgement calls for the group.

| # | What | Problem | My suggestion |
|---|---|---|---|
| 1 | **SST payment on 31 Jan: RM12,800** (SS15) | Too low. SS15 sells about RM426,000 in Nov–Dec. Since SST is 6% on food plus service charge, the SST collected is about **RM24,100**. | Change it to RM24,100. The headline stays the same (lowest point RM9,844 on 24 Dec). Only the worst case goes deeper: from −RM2,490 to −RM13,790 on 1 Feb. |
| 2 | **Overtime alert: "staff above 48 hours"** (Labour page) | Malaysia's Employment Act limit has been **45 hours a week** since 1 Jan 2023. | Change it to 45 hours. |
| 3 | **Sales for the week of 1–7 Dec** | The forecast page shows actual sales of RM49,460. The Labour page's daily figures for the same 7 days (which match the dashboard chart) add up to **RM48,850**. | Use RM48,850 in both places. The forecast error (WAPE) changes from 3.3% to **3.0%**, and I'll update the Demo guide to match. |
| 4 | **Labour cost: 27.3% (Labour page) vs 30.7% (Outlets page)** | The Labour page covers one week of wages only. The Outlets page uses full monthly payroll (RM62,000), which includes EPF, SOCSO and EIS. | Add a note to the Labour page: "wages only, before EPF, SOCSO and EIS". |
| 5 | **Value report: "Duplicate payments caught RM128.20"** | That money goes back to the diners, so the restaurant doesn't gain it. Counting it as value is generous. | Group decides: keep it, or list it without adding it to the total. Without it, the total goes from RM5,546 (28× the fee) to RM5,417 (27×). |
| 6 | **Value report: voucher profit RM4,276** | This is 77% of the total RM5,546. It assumes **35% of DRAGON10 redemptions are new visits** and a 65% gross margin. | Member 4 to confirm the 35%. Without voucher profit the value is RM1,270, still about 6× the RM198 fee. |
| 7 | **Daily closing, 7 Dec** | Counted cash is RM42 short of the POS. The report's net sales (RM5,020) match the counted cash, but the POS figure would be RM5,062. Very minor. | Probably leave it. Tell me if your lecturer is strict on this. |

---

## B. Assumptions for the group to confirm

### Business model
| Number | Where it shows | Note |
|---|---|---|
| RM99 per outlet per month | Landing page, Subscription, Value report | Marked "illustrative". Two outlets = RM198. |
| 30-day free trial; demo is on day 18 | Dashboard, sidebar, Value report | Trial started 21 Nov 2026. |
| Diners pay RM0 | Landing page, diner app | JomSplit never holds money. |

### Table 8 bill (diner app)
| Number | Note |
|---|---|
| Service charge 10%, SST 6% on (food after voucher + service charge) | Order: voucher, then service charge, then SST. |
| Voucher DRAGON10: RM10 off, minimum spend RM150 | Paid for by the restaurant, not JomSplit. |
| 11 items = RM182.00 → total **RM200.55** | After staff remove the duplicate Iced Lemon Tea (RM6.50). |
| Shares (By item): Aiman 42.61 · Mei Ling 51.24 · Jason 49.77 · Arjun 56.93 | Shares always add up exactly to RM200.55. |
| Diner budget RM300/month; RM238.60 spent before tonight | Home tab overspending alert. |
| Employer policy: client meals up to RM80 per person | Employer verify page. |
| Reward points: RM1 = 1 point, 100 points = RM5 off | Works out to 5% back. Is that what the group wants? |

### Forecast (Financial Assistant) – SS15 Subang
| Number | Note |
|---|---|
| Bank balance today RM21,000; reserve target RM15,000 | |
| Average daily sales Sun–Sat: 8,300 · 5,100 · 5,300 · 5,500 · 6,000 · 8,500 · 9,700 | About RM48,400 a week, RM210,000 a month. November actual: RM201,630. |
| Payment mix: cash 22%, card 33%, e-wallet/QR 45% | |
| Processing fees (MDR): card 1.5%, e-wallet 0.8% | Card money arrives 2 days later, e-wallet the next day. |
| Food suppliers: 34% of sales, paid every Monday | |
| Other daily costs (gas, part-timers, packaging, marketing): 14% of sales | |
| Rent RM16,500 (1st) · loan RM2,800 (15th) · utilities RM4,600 (18th) · payroll RM62,000 (24th) | |
| Year-end bonus RM9,000 on 23 Dec | |
| SST payment on 31 Jan: RM24,100 | Was RM12,800, fixed (see A1). |
| Seasons: Christmas ×1.15, early January ×0.90, Chinese New Year ×1.25 | |
| Best case: sales +8%, costs −3% · Worst case: sales −12%, costs +5% | |
| Cost of one extra full-time staff: RM2,600/month | Used on the Scenarios page. |
| Promotion: +6% sales, voucher cost 2.5% of sales, RM1,500 set-up | Scenarios page. |

**Results with these numbers (from the prototype's own calculation):**
- **Base case:** lowest point **RM9,844 on Thu 24 Dec** (payroll day), below the RM15,000 reserve.
- **Best case:** lowest point RM16,466, always above the reserve.
- **Worst case:** goes below RM0 on 1 Feb 2027.
- **Scenario:** paying suppliers 14 days later lifts the lowest point to RM26,399.

### Bangsar outlet
| Number | Note |
|---|---|
| Sales 76% of SS15; fixed costs 74% of SS15 | |
| Bank balance RM21,800; reserve RM11,000 | |
| Data "Incomplete" until the bank statement is uploaded | The forecast is blocked until then. That's on purpose for the demo. |

### Restaurant pages
| Number | Where |
|---|---|
| November budget RM184,500 vs actual RM189,250; revenue RM205,000 budget vs RM201,630 actual | Budget page |
| E-wallet settlement on 6 Dec is RM24.46 short | Reconciliation page |
| Reconciliation time saved: 12.5 hours × RM30/hour | Value report. The average staff wage on the Labour page is about RM18/hour, so RM30 assumes manager time. |
| Unpaid shares recovered RM742.30 (9 reminders) | Value report |
| 1,284 group bills, settle time 3 min (was ~11 min) | Value report |
| DRAGON10: 420 issued, 138 used, cost RM1,380, sales RM24,860 | Rewards page |
| Points outstanding 18,240 = RM912 owed to diners | Rewards page |
| 4 order alerts, RM113.60 open; RM1,846.20 found in 30 days | Order checks page (P3) |
| Labour week: RM13,320 wages, 732 hours; overtime alert above 45 hours | Labour page (P3) |
| Forecast error (WAPE) 3.0% over 4 weeks | Forecast page, Value report, Demo guide |
| 4 reviews, average 4.3/5 | Verified feedback page (P3) |

### Health Check
- 8 questions in 5 areas: cash visibility, reconciliation, resilience, growth, data.
- Each answer scores 0, 1 or 2, and the total is shown out of 100.
- **70 or more = Good**, **45–69 = Needs attention**, **under 45 = At risk**.
- The report always says it is **not a credit score**.

### New restaurant sign-ups
- A new restaurant sees Dragon One Dining's **sample data**, with a note saying so.
- Is that OK, or should new sign-ups see empty pages?

---

*All figures are illustrative, pending Member 4 validation.*
