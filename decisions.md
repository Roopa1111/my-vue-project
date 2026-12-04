# Engineering & Product Decisions — 100X Longevity Console

## 1. AI vs. Hand-Crafted Work

- **Technology Choices & Initial Setup:** I chose **Vue 3 + TypeScript** instead of React because I was already familiar with Vue 3 and TypeScript. TypeScript also helps catch errors and makes the code more reliable. I used AI to create the initial components, CSS theme variables, and sample data for testing.

- **What Needed Manual Checking and Improvements:** I manually checked and improved the generated code to handle missing data correctly. For example, if wearable data or member information is missing, the application should show `"No data"` instead of displaying `0`. I also checked that switching to the `group_admin` role hides all Operations-only controls. Additionally, I tested the layout on mobile screens (down to 390px) and verified that pressing the `Escape` key closes modal windows. I also made manual changes to certain functionalities, such as timestamp handling, and corrected styling issues to improve the overall UI appearance, consistency, and user experience.

## 2. Pagination & Query Stability at 10,000+ Members

- **Preventing Duplicate Rows When New Members Are Added:** Normal page-based pagination (`OFFSET / LIMIT`) can cause duplicate or missing records when new members are added while someone is viewing a page. This happens because the records can shift between pages. To avoid this, we can use **keyset (cursor) pagination**. It uses a fixed order, such as `(created_at DESC, id DESC)`, to keep records in the correct order. The next request uses the last record's date and ID to fetch the next set of records without repeating previously displayed records.

- **Fast Search & Filtering for 10,000+ Members:**
  - Store important information such as `full_name`, `status`, `plan_tier`, and the last four digits of the phone number (`phone_last4`) in separate database columns. This makes searching easier.
  - Create database indexes on frequently used fields such as `status`, `plan_tier`, and `id`. Use suitable search indexes for names and phone numbers instead of searching every record without indexes. This helps improve search speed.
  - On the frontend, use **debouncing** so the application waits around 200–300 milliseconds after the user stops typing before sending a search request.
  - Reset the current page or cursor whenever the search text or filters change.
  - Handle API responses carefully so that an older response does not overwrite newer search results. We can use `AbortController` or a request counter to prevent this.

## 3. Safe Rollout of a Breaking Field Change (`status` -> `accountState`)

- **Rollout Order:**
  1. **Backend Dual-Write / Dual-Read (Expand):** First, update the backend API to support both `status` and `accountState`. Both fields should return the same value. If the API allows updates, it should also accept either field. Deploy these backend changes first so that existing frontend code continues to work.

  2. **Frontend Compatibility & Cutover:** Next, update the frontend to use `accountState` when available. If it is missing, use the old `status` field as a fallback. For example: `response.accountState ?? response.status`. Keep this conversion in one common API handling function instead of repeating it in different components. Deploy the updated frontend and allow older browser sessions to finish or refresh.

  3. **Backend Deprecation & Removal (Contract):** Once monitoring confirms that no active frontend clients depend only on the old `status` field, remove that field in a separate backend release.

- **Metrics & Errors to Monitor:** Monitor the following during the rollout:
  - Any increase in API errors such as HTTP `4xx` or `5xx`.
  - Frontend errors related to missing or incorrect data.
  - Empty or `"Unknown"` status labels in the members table.
  - Failures when updating member status.

- **Stop Criteria:** Stop the rollout if errors increase beyond normal levels, status information is missing from the members table, or status updates fail in the new frontend version.

- **Rollback Step:** If the new frontend causes problems, restore the previous frontend version. This is safe as long as the backend still provides the old `status` field. If the backend change causes the issue, restore the old backend version or enable the old `status` field again.
