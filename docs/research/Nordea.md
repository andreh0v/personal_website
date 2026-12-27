
## Summary

Nordea is the largest Nordic bank, with operations in Sweden, Finland, Norway and Denmark. It earns a stable ROE of 15–16% with one of the lowest cost/income ratios in European banking, and it is still cutting costs. The market prices the stock as if the paused buybacks never return: discounted dividends alone are worth roughly today's price. Base-case fair value is **about 218 SEK** (+24%), with a scenario range of 100–263 SEK, a Monte Carlo median of 199, and book value at about 101 SEK (a reference point, not a floor: banks can and do trade below book).

## Business

- **How it makes money (9M 2026):** net interest income 60% of income (EUR 5.3bn), fees and commissions 29% (savings, cards, lending fees), fair value/markets 8%, insurance 3%. Total income is about EUR 11.9bn in 2026E and net profit about EUR 4.7bn.
- **Business areas:** Personal Banking (mortgages and household deposits), Business Banking (SMEs), Large Corporates & Institutions, and Asset & Wealth Management (record AUM of EUR 509bn, +13% y/y).
- **Market position:** one of the largest banks in each Nordic country and number one in Finland. Scale gives a cost/income ratio of about 46%, with a 2030 target of 40–42%. Loan losses are below normal: 7bp in Q3 against a long-term expectation of about 10bp. CET1 is 15.8% against a 13.9% requirement.

### What drives earnings

1. **Net interest margin and volumes (60% of income).** NIM was 1.53% in Q3, down from 1.59%, as mortgage competition in Sweden and Norway and a Danish retail price cut eat into lending margins. Higher policy rates lift deposit margins: Nordea says +0.5pp on rates ≈ +EUR 200–250m NII in year one, and more in years 2–3 as its deposit hedge (average maturity about 3 years) rolls over. Volumes: mortgages +2% y/y, corporate lending +8%. *Model: ±10bp NIM ≈ ±17 SEK per share.*
2. **Fees from savings (29% of income).** These are driven by assets under management (EUR 509bn), which depend on market levels × fee margin + net inflows. Q3 savings income was +14%, but net inflows were below last year's, so part of the growth comes from rising markets rather than new money. A 20% fall in equity markets would hit this line directly. Cards, payments and lending fees are more stable. *Model: fee growth −2pp a year ≈ −9 SEK.*
3. **Cost discipline (cost/income about 46% today, target 40–42% by 2030).** In March 2026 Nordea announced about 1,500 job cuts in 2026–27, linked to AI and automation, with a EUR 190m restructuring charge booked in Q1 2026. Savings are expected to be at least EUR 150m a year from 2028, and the target is at least EUR 600m of gross cost take-out by 2030. Part of this is reinvested in technology, so costs still grow, but more slowly than income. *My base case assumes +2.5% a year and ends at 43% cost/income in 2030, so it is more cautious than management's target. Each +1pp of cost growth ≈ −6 SEK; EUR 150m of savings ≈ +5 SEK.*
4. **Loan losses (normal about 10bp of loans, 7bp in Q3).** Stage 3 (impaired) loans are 0.91% of the book, Stage 2 (watch list) about 5%, and provisions EUR 1.3bn. Exposures to watch: floating-rate mortgages in Sweden and Norway, commercial real estate, and a few large Danish corporates (EUR 99m of LC&I Denmark losses so far this year). Normal-sized changes matter little (+5bp ≈ −7 SEK), but a crisis year at 60–80bp wipes out most of a year's profit.
5. **Capital and distributions.** CET1 is 15.8% against a target of 15.4% (13.9% requirement + 1.5pp management buffer), so about EUR 0.6bn is excess today. Policy: 60–70% of profit as dividends, plus buybacks of whatever is above target. The 2026–2030 plan is to distribute more than EUR 20bn, about 38% of today's market cap over five years (roughly 7–8% a year). The ECB's IRB model review (decision expected in 2027) may raise REA, which is why buybacks are paused. Each +5% on REA ties up about EUR 1.3bn of extra capital.
6. **Markets / fair value result (8% of income, about EUR 1bn a year).** Customer trading in FX, rates and bonds, plus Treasury. It is volatile (−19% in Q3) but small for the value (±EUR 150m ≈ ±5 SEK).
7. **Currency.** Nordea reports in EUR but earns much of its income in SEK, NOK and DKK. A weaker SEK or NOK lowers EUR profit, and because the share trades in SEK, EUR/SEK also translates the value directly (±5% ≈ ±10 SEK).

## Valuation

Banks are valued on their equity, not with a DCF, because deposits and debt are the raw material of the business, not its financing. The model forecasts 2026–2030 from the drivers: loans → interest-earning base × NIM → NII; then fees, costs, loan losses (in basis points of loans) and tax give the profit. On the capital side, risk exposure amount (REA) = loans × risk density × ECB uplift, and CET1 capital rolls forward each year. Buybacks are only paid from capital above the requirement plus the 1.5pp (150bp) management buffer, and they are paused until the ECB decision.

Four valuation methods are weighted 35/35/20/10:

- **Residual income:** book value + PV of (profit − cost of equity × book)
- **Total payout:** PV of dividends and buybacks
- **P/B–ROE regression against 8 Nordic peers:** P/B = 0.38 + 0.100 × ROE%, R² 0.47. It implies 2.04× book for Nordea's sustainable ROE of about 16.6%.
- **P/E against the peer median:** 12.25× on 2027E EPS, against Nordea's 10.5×

**Key assumptions (base):** loan growth 3.5% a year, NIM path from 1.53% +5bp (rate hikes), fees +5%, costs +2.5%, loan losses 11bp, a 4% REA uplift from the ECB review, tax 23%, payout 70%, cost of equity 9.75%, long-term growth 3%. Every number the model uses is in [assumptions.csv](research/files/nordea_assumptions.csv), and the Excel Data sheet lists the source of each.

| Scenario | Fair value (SEK) | vs price |
|---|---|---|
| Bull | 263 | +50% |
| **Base** | **218** | **+24%** |
| Rates bite (higher for longer hurts borrowers) | 173 | −1% |
| Bear (rate cuts, margin squeeze) | 151 | −14% |
| Severe (Nordic property crisis) | 100 | −43% |

Monte Carlo (50,000 runs): median 199, 10th–90th percentile 159–239, 5th percentile 146. Fair value comes out below today's price in 22% of runs.

![Football field: value range per method](research/img/nordea_football_field.png)

![Monte Carlo: EPS and ROE paths and fair-value distribution](research/img/nordea_mc_chart.png)


**Sensitivity (change in base fair value):**

- NIM ±10bp: ±17 SEK
- Cost of equity +0.25pp: −5 SEK (+0.5pp: −10)
- Fee growth −2pp a year: −9 SEK
- Loan losses +5bp: −7 SEK
- Cost growth +1pp: −6 SEK
- ECB REA uplift +5pp: −5 SEK
- Loan growth −1pp: −3 SEK

About 41% of the value sits in the terminal value. On the two discounted methods, today's price implies a cost of equity of about 11.5%, against 9.75% in the model. If the market is right to demand 11.5%, the upside on those two methods is gone.

## Risks

- **Margin squeeze:** mortgage price competition or a turn to rate cuts takes NIM toward 1.4% (the bear case, about 151 SEK).
- **Credit:** floating-rate Nordic mortgages and commercial real estate under higher-for-longer rates and an energy shock. Losses of 20–75bp take the value to 100–173 SEK.
- **ECB IRB review:** a larger REA increase than assumed delays buybacks further.
- **Regulation and legal:** AML history. The Danish 2012–15 case ended on 9 Nov 2026 with a DKK 155m fine, against DKK 6.6bn sought.
- **Currency:** a stronger SEK lowers the SEK value one-for-one; for a NOK-based investor, SEK/NOK also matters.
- **Model risk:** ROE against cost of equity drives most of the value. A cost of equity of 10.5% instead of 9.75% lowers fair value to about 203 SEK; at about 11.5% the discounted value equals today's price.

## Conclusion

At about 176 SEK, Nordea trades below my base-case value of 218 SEK and below the Monte Carlo median of 199, but not by enough to be clearly cheap: the discounted methods imply a cost of equity of about 11.5% against my 9.75%. The upside rests on two things: that the paused buybacks restart after the ECB's IRB review, and that loan losses stay near normal levels through the Nordic property downturn. If losses stay around 10–15bp, I expect the capital return (more than EUR 20bn by 2030) to close most of the gap. In a severe property crisis the value falls to about 100 SEK, roughly book value.

 I see a severe crisis as unlikely. Nordic mortgage borrowers are personally liable for their loans, amortisation and loan-to-value rules limit risky lending, and the banks are stress-tested every year. Nordea's loan losses stayed low through 2008–09, 2020 and the 2023 commercial property stress. The risk is not zero, though: Nordic households are highly indebted, and regulators protect the financial system rather than shareholders.

I hold a small position (about 0.65% of my portfolio) and plan to build it towards 2% in steps: part now, and the rest below about 167 SEK or after a Q4 report on 28 January that confirms NIM of at least 1.50% and stable credit quality. Banks add sector diversification to my portfolio, but they are cyclical and do not lower its volatility on their own.


## What would change my mind

- **More bullish:** an ECB decision with an REA uplift of 3% or less and buybacks restarted; NIM holding at 1.53% or higher; cost/income trending toward 43%; the job cuts delivering the EUR 150m of savings.
- **More bearish:** NIM below 1.50% for two quarters; loan losses above 15bp or Stage 2 loans rising from 5%; an ECB REA uplift above 8%; mortgage volumes shrinking; house prices falling more than 10%.
- **Price signals:** below about 167 SEK there is a margin of safety even on cautious assumptions; above 218 the base case is priced in.
- **Next checkpoint:** the Q4 2026 report on 28 January 2027.

## Disclosure

Written by Fredrik on 20 December 2026, with Nordea at 175.65 SEK (Nasdaq Stockholm). This is my own analysis for learning purposes, not investment advice. I hold shares in Nordea at the time of writing and will likely trade in the next 30 days. The fair value is a model estimate based on the assumptions in [assumptions.csv](research/files/nordea_assumptions.csv). It can be badly wrong (scenario range 100–263 SEK) and will not be updated continuously. Sources: Nordea Q3 2026 interim report, ECB/Riksbank/Norges Bank, stockanalysis.com and Nordnet peer data (Nov–Dec 2026).

Corrected 27 December 2026: the P/B for SpareBank 1 SMN, the sensitivities and the implied cost of equity were wrong in the first version. Base fair value changed from 217 to 218 SEK.
