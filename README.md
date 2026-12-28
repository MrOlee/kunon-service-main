This is a [Next.js](https://nextjs.org/) project bootstrapped for the AI Short Generator.

## Getting Started

Install the dependencies:

```bash
npm install
```

Copy `.env.example` to `.env.local` and fill in the Supabase project URL and
publishable key from the project's Connect dialog:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Apply the database migration in `supabase/migrations/` to the Supabase
project. It creates the `ideas` table with Row Level Security so each signed-in
user can only read, insert, and delete their own ideas.

Then run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Features

- Supabase Auth email and password login
- Dashboard home page
- Niche Finder page with modern yellow/pink UI
- Saved ideas stored in Supabase Postgres
