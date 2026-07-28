# FullEnrich — app redesign prototype

Prototype for a complete redesign of the FullEnrich web application. FullEnrich helps go-to-market teams find the people and companies that match their ICP, organize them into lists, and enrich them with verified contact information — mobile numbers, work emails, and personal emails.

To run it: `npm install && npm run dev`, then open `/v1/leads`.

This document describes the product structure, the core business logic, and the data model the new design is built on.

## Product structure

The app has three main areas.

### Search

Browse the FullEnrich database to find people and companies matching your ICP.

- Search and filter the database of B2B people and companies.
- Save the people and companies you find to a list.
- Launch an enrichment on them, with or without saving them to a list.
- Push people and companies to your CRM.

### Leads

Everything you have saved or enriched, organized into lists. This is the only area implemented in the prototype so far.

- Browse all your people and all your companies, or open a specific list.
- Create, rename, recolor, and delete lists. Lists are searchable and filterable (owner, creation date, update date, member count).
- Edit any field of a record inline. Records are shared workspace-wide, so an edit applies for everyone.
- Filter a people view by enrichment job to see exactly who went through a given run.
- Read enrichment results for the current view in the Details sidebar: per-field donuts (found / not found, verification statuses) and the list of enrichment jobs with their analytics (per-field results, providers checked, success rate, credits spent).
- Start an enrichment from a selection of leads.

### Enrichments

Start new manual enrichments and follow their progress.

- Upload a CSV of names + companies so FullEnrich finds their mobile numbers, work emails, and/or personal emails.
- Run a reverse lookup: upload emails and get the full B2B profile behind each one.
- Enrich people directly in your CRM (HubSpot or Salesforce).
- An enrichment isn't tied to a list — it runs on people, who may also belong to lists.

## Core business logic

### Enrichment jobs

- **Three types:**
  - **Contact info enrichment** — find phones and/or emails for known people.
  - **Reverse lookup** — the email is the input, so the work email is a given; the job finds the profile behind it.
  - **CRM enrichment** — enrich people living in HubSpot or Salesforce.
- **Targets:** a job tries to find one or more fields — mobile number, work email, personal email. Jobs have no user-given name; the UI derives one from type + targets ("Full enrichment", "Phone + Work email enrichment", "Reverse email lookup", "CRM enrichment").
- **Lifecycle:** a job is either **in progress** (a growing fraction of its people has been processed), **completed**, or **failed**. A failed job processed nobody and charges nothing.
- **Sources:** a job's input can come from a CSV upload, a selection of leads, or a CRM sync.

### Results and verification

- **Emails** come with a verification status: **valid**, **catch-all**, or **invalid**.
- **Phone numbers** are classified as **mobile** or **landline**.
- **"Not found" means enriched with no result.** People who never went through an enrichment targeting a field are not counted in that field's stats — result analytics only describe attempted people, so each field can have a different population.
- **Credits** are spent per result found: a phone costs 10 credits, an email costs 1.

### Lists and jobs

- **The person is the core entity.** Lists and enrichment jobs both attach to people; jobs and lists are never linked directly.
- The leads page is a view over people that can be filtered by list, by enrichment job, or by both combined (a job inside a list).
- On a list page, the sidebar shows every job at least one member of the list went through, with analytics scoped to those members — not the whole run. The all-people page shows every job with its full numbers.
- **Enrichment history follows the person, not the list.** Moving a contact between lists doesn't change which jobs it went through — a person enriched in one list keeps its data everywhere it appears.
- Deleting a list only removes memberships; the people, their jobs, and their results are untouched.

### Use cases

The same model covers both motions:

- **Sales/outbound** — lists of buyers enriched with phones and work emails.
- **Recruiting** — lists of candidates enriched with phones and personal emails, since candidates are reached outside work channels.

## Data model

### Entities

| Entity             | Description                                 | Key attributes                                                                                                                                                            |
| ------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **List**           | A named collection of people _or_ companies | name, icon, color, type (`people`                                                                                                                                         | `company`), owner, created/updated dates |
| **Person**         | An individual lead                          | name, company, job title, location, social URL; enrichable fields: mobile number, work email, personal email; company attributes (headcount, location, industry, funding) |
| **Company**        | An organization                             | name, website, social URL, headcount, location, industry, funding                                                                                                         |
| **Enrichment job** | One enrichment run                          | type, status, targeted fields, source, creator, dates, providers checked, progress                                                                                        |

### Relationships

```mermaid
erDiagram
    LIST ||--o{ PERSON : "members (many-to-many)"
    LIST ||--o{ COMPANY : "members (many-to-many)"
    ENRICHMENT_JOB }o--o{ PERSON : "enrolled"
```

- **Person ↔ List** and **Company ↔ List**: many-to-many. A record can belong to any number of lists; deleting a list removes memberships but never the records.
- **Person ↔ Enrichment job**: many-to-many. A person remembers every job it went through; this is independent of list membership.
- **List ↔ Enrichment job**: no direct relationship. Their connection is derived through shared people — a job "appears in" a list when at least one list member went through it.
- **Person → Company**: people carry their company's attributes (headcount, industry…), so everyone at the same company shares them.

### Derived data

Some values are computed rather than stored:

- **Job analytics** — per-field found counts, success rate, and credits spent are aggregated from the outcomes of the job's people; on a list page they are scoped to the job's members in that list.
- **Job ↔ list relationships** — computed from shared people, never stored.
- **Job names** — derived from type + targeted fields.
- **Field-level stats in views** — donut populations are recomputed per view (list or all people, plus any active job filter), counting only people whose field was actually attempted.
