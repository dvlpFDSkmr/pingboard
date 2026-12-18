# Continue from Workbook 3, page 46

This project ZIP is updated from your uploaded `pingboard-main.zip`. The continuation starts at **page 46 / Exercise 5.3 continuation**, and includes the remaining work through **page 126**.

## First run

1. Extract this folder and open it in VS Code.
2. Create `.env` from `.env.example`. Set your MySQL password, a long random `JWT_SECRET`, and the email that should become the first admin in `ADMIN_EMAIL`.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Create the MySQL database if it does not exist:

   ```sql
   CREATE DATABASE pingboard;
   ```

5. The workbook adds account ownership to the old database structure. This is a disposable learning database, so reset the earlier sample data and apply the updated schema:

   ```bash
   npx prisma migrate reset
   npx prisma migrate dev --name add_users
   npx prisma generate
   ```

   The `migrate reset` command deletes existing local practice records. Do not run it against data you need.

6. Start Next.js:

   ```bash
   npm run dev
   ```

7. Open `/register`. Register the email set in `ADMIN_EMAIL` first so that account receives the ADMIN role.

## What is included after page 45

- Validation completion and shared errors (5.3–5.4)
- Authentication, user ownership, roles, and login/register screens (Checkpoint 6)
- Middleware pipeline, admin tools, and SSRF URL guard (Checkpoint 7)
- Dashboard DOWN banner, search/filter/sort, PDF download, detail page, and Check All (Part 4)

## Notes

- Keep using the **Pages Router** (`pages/` and `pages/api/`), not the App Router.
- The `.env` file is intentionally not included. Never commit it.
- This is a manual-check learning project; it has no scheduler or notifications.
- Install dependencies before running TypeScript/build checks. The uploaded archive did not contain `node_modules`, and a dependency install could not be completed in this environment, so a full Next.js build has not been verified here.
