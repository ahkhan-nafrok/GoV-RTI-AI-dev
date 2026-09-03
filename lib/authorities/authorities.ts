import type { Authority } from "@/lib/validation/schema";

export const authorities: Authority[] = [
  // ============================================================
  // PASSPORT / IDENTITY / CITIZEN SERVICES
  // ============================================================

  {
    id: "passport-seva-moea",
    name: "Passport Seva / Regional Passport Office",
    ministry: "Ministry of External Affairs",
    department: "Passport Seva Division",
    scope:
      "Passport application status, issuance delays, police verification records, passport processing records and correspondence relating to passport applications.",
  },

  {
    id: "uidai",
    name: "Unique Identification Authority of India (UIDAI)",
    ministry: "Ministry of Electronics and Information Technology",
    scope:
      "Aadhaar enrolment and update status, authentication-related records and processing records. Never recommend disclosure of the Aadhaar number itself.",
  },

  {
    id: "election-commission",
    name: "Election Commission of India",
    ministry: "Constitutional Authority",
    scope:
      "Election Commission records, electoral roll administration at the central level, election-related orders, expenditure and administrative records maintained by the Commission.",
  },

  // ============================================================
  // LABOUR / PF / EMPLOYMENT
  // ============================================================
{
  id: "jal-jeevan-mission",
  name: "Department of Drinking Water & Sanitation — Jal Jeevan Mission",
  ministry: "Ministry of Jal Shakti",
  department: "Department of Drinking Water & Sanitation",
  jurisdiction: "central",
  scope:
    "Central records relating to Jal Jeevan Mission, including central financial assistance, fund releases, programme monitoring, implementation guidance, water-supply coverage and records maintained by the National Jal Jeevan Mission.",
},
  {
    id: "epfo",
    name: "Employees' Provident Fund Organisation (EPFO)",
    ministry: "Ministry of Labour and Employment",
    scope:
      "Provident fund account status, withdrawal and transfer claims, employer contribution records, pension processing and correspondence relating to EPFO services.",
  },

  {
    id: "esic",
    name: "Employees' State Insurance Corporation (ESIC)",
    ministry: "Ministry of Labour and Employment",
    scope:
      "ESI insurance records, employee registration, contribution records, benefit claims, reimbursement and processing status maintained by ESIC.",
  },

  // ============================================================
  // EDUCATION / STUDENTS
  // ============================================================

  {
    id: "education-scholarships",
    name: "Ministry of Education — Scholarship Division",
    ministry: "Ministry of Education",
    department: "Department of Higher Education / relevant scholarship division",
    scope:
      "Central government scholarship and fellowship processing, sanction, disbursal records and reasons for delay or withholding where maintained by the Ministry.",
  },

  {
    id: "ugc",
    name: "University Grants Commission (UGC)",
    ministry: "Ministry of Education",
    scope:
      "UGC scholarships and fellowships, university recognition, grants, regulatory records, higher-education complaints and records maintained by UGC.",
  },

  {
    id: "aicte",
    name: "All India Council for Technical Education (AICTE)",
    ministry: "Ministry of Education",
    scope:
      "Approval and recognition of technical institutions and programmes, AICTE scholarships, grants, regulatory records and applications maintained by AICTE.",
  },

  {
    id: "nta",
    name: "National Testing Agency (NTA)",
    ministry: "Ministry of Education",
    scope:
      "Records relating to examinations conducted by NTA, application status, examination administration, answer-key and result-related records subject to applicable disclosure rules.",
  },

  {
    id: "cbse",
    name: "Central Board of Secondary Education (CBSE)",
    ministry: "Ministry of Education",
    scope:
      "CBSE examination records, certificates, affiliation records, school-related records and administrative information maintained by CBSE.",
  },

  // ============================================================
  // RAILWAYS / TRANSPORT
  // ============================================================

  {
    id: "irctc",
    name: "Indian Railway Catering and Tourism Corporation (IRCTC)",
    ministry: "Ministry of Railways",
    scope:
      "Railway ticket booking and refund transaction records, catering/tourism services and complaints or transactions maintained through IRCTC systems.",
  },

  {
    id: "railways-general",
    name: "Ministry of Railways — Zonal Railway CPIO",
    ministry: "Ministry of Railways",
    scope:
      "Train service records, railway station infrastructure, railway operations, safety, maintenance, tenders and works maintained by the relevant Zonal Railway.",
  },

  {
    id: "nhai",
    name: "National Highways Authority of India (NHAI)",
    ministry: "Ministry of Road Transport and Highways",
    scope:
      "National highway construction, maintenance, toll operations, project expenditure, contractors, tenders and project records maintained by NHAI.",
  },

  {
    id: "morth",
    name: "Ministry of Road Transport and Highways",
    ministry: "Ministry of Road Transport and Highways",
    scope:
      "Central road transport policy, national highway administration, central transport schemes, policy records and information maintained directly by the Ministry.",
  },

  // ============================================================
  // RURAL DEVELOPMENT / VILLAGE / MGNREGA
  // ============================================================

  {
    id: "rural-development",
    name: "Ministry of Rural Development",
    ministry: "Ministry of Rural Development",
    scope:
      "Central rural development schemes, scheme guidelines, central funds, implementation monitoring and records maintained by the Ministry.",
  },

  {
    id: "mgnrega-central",
    name: "Ministry of Rural Development — MGNREGA",
    ministry: "Ministry of Rural Development",
    department: "Department of Rural Development",
    scope:
      "Central MGNREGA programme records, fund releases, scheme guidelines, employment and wage-related programme data maintained at the central level.",
  },

  // ============================================================
  // FOOD / RATION / PDS
  // ============================================================

  {
    id: "food-public-distribution",
    name: "Department of Food and Public Distribution",
    ministry: "Ministry of Consumer Affairs, Food and Public Distribution",
    scope:
      "Central foodgrain procurement, allocation, storage, food subsidy, National Food Security Act and central Public Distribution System records.",
  },

  {
    id: "fci",
    name: "Food Corporation of India (FCI)",
    ministry: "Ministry of Consumer Affairs, Food and Public Distribution",
    scope:
      "Foodgrain procurement, storage, movement, stock records, contracts, payments and operational records maintained by FCI.",
  },

  // ============================================================
  // FINANCE / TAX
  // ============================================================

  {
    id: "income-tax-dept",
    name: "Income Tax Department — Jurisdictional CPIO",
    ministry: "Ministry of Finance",
    department: "Central Board of Direct Taxes",
    scope:
      "Income-tax refund status, assessment records, notices, processing records and correspondence relating to a taxpayer's filed return, subject to applicable exemptions.",
  },

  {
    id: "cbic",
    name: "Central Board of Indirect Taxes and Customs (CBIC)",
    ministry: "Ministry of Finance",
    scope:
      "GST administration under CBIC jurisdiction, customs records, tax/refund processing and central indirect-tax administrative records.",
  },

  {
    id: "financial-services",
    name: "Department of Financial Services",
    ministry: "Ministry of Finance",
    scope:
      "Central government banking and financial-sector schemes, public sector bank policy and administrative records maintained by the Department.",
  },

  {
    id: "rbi",
    name: "Reserve Bank of India (RBI)",
    ministry: "Independent statutory authority",
    scope:
      "Records held by RBI concerning banking regulation, monetary policy, regulated entities, complaints and regulatory actions, subject to RBI's RTI framework and applicable exemptions.",
  },

  // ============================================================
  // GOVERNMENT BANKING / INSURANCE
  // ============================================================

  {
    id: "sbi",
    name: "State Bank of India (SBI)",
    ministry: "Public Sector Bank",
    scope:
      "Records relating to SBI banking services, transactions, complaints and administrative decisions held by SBI, subject to applicable RTI exemptions.",
  },

  {
    id: "lic",
    name: "Life Insurance Corporation of India (LIC)",
    ministry: "Department of Financial Services, Ministry of Finance",
    scope:
      "LIC policy servicing, claims, maturity, premium and administrative records held by LIC, subject to applicable exemptions.",
  },

  // ============================================================
  // HEALTH
  // ============================================================

  {
    id: "health-family-welfare",
    name: "Department of Health and Family Welfare",
    ministry: "Ministry of Health and Family Welfare",
    scope:
      "Central health schemes, programme implementation, health administration and records maintained by the Department of Health and Family Welfare.",
  },

  {
    id: "health-research",
    name: "Department of Health Research",
    ministry: "Ministry of Health and Family Welfare",
    scope:
      "Government health research programmes, grants, research administration and records maintained by the Department of Health Research.",
  },

  {
    id: "aiims",
    name: "All India Institute of Medical Sciences (AIIMS)",
    ministry: "Ministry of Health and Family Welfare",
    scope:
      "AIIMS administrative records, hospital administration, recruitment, procurement, institutional expenditure and other records held by the relevant AIIMS institution.",
  },

  // ============================================================
  // HOUSING / PUBLIC WORKS / URBAN
  // ============================================================

  {
    id: "mohua",
    name: "Ministry of Housing and Urban Affairs",
    ministry: "Ministry of Housing and Urban Affairs",
    scope:
      "Central urban development schemes, housing programmes, central government urban policy, funding and implementation records maintained by the Ministry.",
  },

  {
    id: "cpwd",
    name: "Central Public Works Department (CPWD)",
    ministry: "Ministry of Housing and Urban Affairs",
    scope:
      "Central government building construction, maintenance, tenders, contractors, project expenditure and works executed by CPWD.",
  },

  // ============================================================
  // SOCIAL WELFARE
  // ============================================================

  {
    id: "social-justice",
    name: "Department of Social Justice and Empowerment",
    ministry: "Ministry of Social Justice and Empowerment",
    scope:
      "Central welfare schemes, scholarships and programmes for eligible social groups, fund allocation, implementation and administrative records maintained by the Department.",
  },

  {
    id: "tribal-affairs",
    name: "Ministry of Tribal Affairs",
    ministry: "Ministry of Tribal Affairs",
    scope:
      "Central tribal welfare schemes, scholarships, grants, programme implementation and records maintained by the Ministry.",
  },

  {
    id: "women-child-development",
    name: "Ministry of Women and Child Development",
    ministry: "Ministry of Women and Child Development",
    scope:
      "Central women and child welfare schemes, programme funding, implementation and administrative records maintained by the Ministry.",
  },

  // ============================================================
  // TELECOM / DIGITAL GOVERNMENT
  // ============================================================

  {
    id: "department-telecommunications",
    name: "Department of Telecommunications (DoT)",
    ministry: "Ministry of Communications",
    scope:
      "Telecommunications policy, licensing, spectrum administration, telecom service regulation and records maintained by the Department.",
  },

  {
    id: "meity",
    name: "Ministry of Electronics and Information Technology (MeitY)",
    ministry: "Ministry of Electronics and Information Technology",
    scope:
      "Central digital-government programmes, electronics and IT policy, e-governance programmes and records maintained directly by MeitY.",
  },

  // ============================================================
  // COMPANY / CORPORATE RECORDS
  // ============================================================

  {
    id: "mca",
    name: "Ministry of Corporate Affairs",
    ministry: "Ministry of Corporate Affairs",
    scope:
      "Corporate administration, company-law administration, Registrar of Companies records and records maintained by the Ministry, subject to applicable disclosure rules.",
  },

  // ============================================================
  // GRIEVANCE / GENERAL CENTRAL GOVERNMENT
  // ============================================================

  {
    id: "darpg-cpgrams",
    name: "Department of Administrative Reforms and Public Grievances (DARPG)",
    ministry: "Ministry of Personnel, Public Grievances and Pensions",
    scope:
      "Records relating to central public grievance administration and complaints handled through CPGRAMS, including status and action records held by DARPG.",
  },

  {
    id: "dopt-general",
    name: "Department of Personnel and Training (DoPT)",
    ministry: "Ministry of Personnel, Public Grievances and Pensions",
    scope:
      "Central government personnel policy, recruitment rules, service regulations and records maintained by DoPT.",
  },
];