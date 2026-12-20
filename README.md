# LoanWise AI — Explainable Loan Default Prediction & Credit Eligibility System

> **Smarter Credit Decisions Through Explainable Machine Learning.**

LoanWise AI is a client-side Indian fintech demonstration built for AI/ML internship showcases. It runs **100% locally in the browser** with real JavaScript implementations of **Logistic Regression**, **CART Decision Tree**, and **Random Forest**—with zero LLMs, zero generative AI APIs, and zero backend servers.

---

## 1. Prerequisites

- **Node.js** (v18 or newer recommended)
- **npm** (bundled with Node.js)
- Any modern web browser (Chrome, Edge, Firefox, Safari)

---

## 2. Installation & Running Locally

```bash
npm install
npm run dev
```

Open the local URL displayed in your terminal (default `http://localhost:3000`).

To create a production build:

```bash
npm run build
```

---

## 3. Core Dependencies

- **React 19** + **Vite** + **Tailwind CSS v4**
- **Recharts** for interactive financial and ML evaluation charts
- **Lucide React** for clean UI iconography
- **Pure JavaScript/TypeScript ML Modules** (`src/ml/`) — no Python or external API required
- **LocalStorage** for persistent demo customers, assessments, segment rules, pricing config, and session state

---

## 4. Demo Customer Account Numbers (Public Customer Portal)

Enter any of these five fictional 8-digit demo accounts on the **Customer Login** tab:

| Account Number | Synthetic Profile | Profile Type |
| :--- | :--- | :--- |
| `10010001` | Abhay Sharma (Mumbai) | Strong salaried, Low Risk |
| `10010002` | Priya Nair (Bengaluru) | Government salaried, Low Risk |
| `10010003` | Vikramaditya Rao (Hyderabad) | Self-employed, Medium Risk |
| `10010004` | Kavita Verma (New Delhi) | Freelance / high DTI, High Risk |
| `10010005` | Siddharth Joshi (Pune) | Business owner, Low/Medium Risk |

---

## 5. Bank Staff Demo Credentials (Admin / Staff Portal)

Simulated demo authentication only. Never enter real bank credentials.

| Role | Username | Email Address | Password |
| :--- | :--- | :--- | :--- |
| Senior Credit Analyst | `admin.credit` | `staff@loanwise-demo.in` | `LoanWise@2026` |
| Risk Model Reviewer | `officer.risk` | `risk@loanwise-demo.in` | `RiskDemo@2026` |

A **Fill Demo Login** button is also provided inside the Bank Staff Login tab for quick evaluation.

---

## 6. Machine Learning Implementation (`src/ml/`)

All three algorithms are trained reproducibly in the browser using a seeded Mulberry32 PRNG (`src/utils/seededRandom.ts`) on a synthetic Indian retail lending dataset (default `1,200` records with ~2% injected missing values to demonstrate imputation):

1. **Preprocessing (`src/ml/preprocessing.ts`)**:
   - Encodes employment stability (type + years) and repayment history score.
   - Stratified train/test split (default 75% / 25%).
   - Median imputation and z-score standardization fit **strictly on the training split** to prevent data leakage.
2. **Logistic Regression (`src/ml/logisticRegression.ts`)**:
   - L2-regularized batch gradient descent on standardized features.
   - Outputs calibrated default probability, log-odds score, loss convergence history, and exact additive per-feature contributions (`w_j × z_j`).
3. **Decision Tree (`src/ml/decisionTree.ts`)**:
   - CART classifier using Gini impurity and candidate quantile splits.
   - Traces and displays the **exact decision path** used for every applicant prediction.
4. **Random Forest (`src/ml/randomForest.ts`)**:
   - Bagged ensemble (default `25` trees) with bootstrap sampling and `√p` random feature subsampling.
   - Computes tree vote counts, averaged Gini feature importance, and **real permutation feature importance** measured directly on the held-out test set.
5. **Evaluation (`src/ml/evaluation.ts`)**:
   - Calculates real held-out **Accuracy**, **Precision**, **Recall**, **F1 Score**, **Confusion Matrix (TP/FP/TN/FN)**, **ROC Curve**, and **AUC**.

No metrics are hardcoded or fabricated. Retrain anytime with custom seed, dataset size, split ratio, depth, tree count, or epoch settings inside **ML Model Performance**.

---

## 7. Using the Dashboards

### Public Customer Portal
- **Overview & Loan Eligibility**: View personalized KPI cards in Indian Rupee format (`₹5,00,000`), eligibility ring gauge, key risk factors, Logistic Regression explanation, and Decision Tree trace.
- **Loan Calculator**: Interactive what-if sliders updating EMI, total interest, affordability, yearly amortization chart, and live ML default probability instantly.
- **Credit Profile**: Semicircular synthetic credit score gauge (300–900), 12-month repayment grid, and feature impact chart.

### Bank Staff / Admin Portal
1. **Overview**: 7 portfolio KPIs, monthly intake trends, risk donut, income distribution, customer segmentation, and recent assessments.
2. **Customer Management**: Search by account number, filter by risk or segment, add/edit/delete synthetic profiles, and view assessment history.
3. **New Loan Assessment**: Analyze applicant details with all 3 models, inspect Explainable AI factors and decision path, save to LocalStorage, export CSV, or open a print-friendly report.
4. **Loan Default Prediction**: Cross-model probability matrix comparing Logistic Regression, Decision Tree, and Random Forest across the entire portfolio.
5. **Customer Segmentation**: Configurable Silver, Gold, Platinum, and Diamond criteria with live reclassification charts.
6. **Explainable AI**: Individual applicant drill-down, global Gini feature importance, standardized LR coefficients, and held-out permutation importance.
7. **ML Model Performance**: Live hyperparameter tuning, retraining, confusion matrices, ROC overlays, and LR log-loss convergence.
8. **Reports & Analytics**: Customer Risk, Loan Applications, Segmentation, ML Performance, and Loan Amount Analysis tabs with CSV exports and print previews.
9. **Settings**: Configurable base interest rates, risk spreads, DTI limits, income multipliers, and LocalStorage demo data reset.

---

## Disclaimer

LoanWise AI is strictly an **educational decision-support demonstration**. All customer profiles, credit scores, and loan applications are synthetic. Demo credit scores are **not** official CIBIL, Experian, Equifax, or CRIF bureau scores, and customer segments are illustrative project tiers—not official RBI or bank classifications. The system never automatically sanctions or rejects a real loan.
