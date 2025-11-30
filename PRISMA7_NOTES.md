# Prisma 7 Migration Notes

This project uses **Prisma 7.0.1**, which has breaking changes from Prisma 6.

## Key Changes in Prisma 7

### 1. Database URL Configuration

**Prisma 6:**
```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

**Prisma 7:**
```prisma
datasource db {
  provider = "mysql"
}
```

The `url` property is removed from the schema. Instead, pass it to the Prisma Client:

```typescript
const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
})
```

### 2. Preview Features

**Prisma 6:**
```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["fullTextSearch", "fullTextIndex"]
}
```

**Prisma 7:**
```prisma
generator client {
  provider = "prisma-client-js"
}
```

FULLTEXT search is now stable and no longer requires preview features flag.

### 3. Client Initialization

The Prisma client in `lib/prisma.ts` has been updated:

```typescript
export const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
})
```

## Running Prisma Commands

**IMPORTANT:** Prisma 7.0.1 CLI commands have a bug where they don't read from `prisma.config.js`. As a workaround:

### Option 1: Use Direct SQL (Recommended for now)

```bash
# Generate Prisma Client (works fine)
npx prisma generate

# Create tables using the provided SQL file
mysql -h localhost -u root -p yousearch < prisma/schema.sql

# View database (pass URL explicitly)
npx prisma studio --url "$DATABASE_URL"
```

### Option 2: Pass --url to each command

```bash
# Generate (works without URL)
npx prisma generate

# View database
npx prisma studio --url "mysql://user:pass@localhost:3306/yousearch"

# Note: db push and migrate don't support --url flag yet in 7.0.1
```

### Future: When Prisma 7 CLI is fixed

```bash
# These should work once the CLI bug is fixed
npx prisma db push
npx prisma migrate dev --name init
npx prisma studio
```

## Environment Variables

Make sure your `.env` file has the `DATABASE_URL`:

```env
DATABASE_URL="mysql://username:password@localhost:3306/yousearch"
```

This is now passed directly to the Prisma Client at runtime instead of being baked into the schema.

## Benefits of Prisma 7

- **Cleaner schema**: No environment variables in schema files
- **Runtime flexibility**: Can change database URL without regenerating client
- **Better multi-environment support**: Same generated client works across all environments
- **Stable features**: FULLTEXT search no longer in preview

## Troubleshooting

### "No datasource found"

Make sure you're passing `datasourceUrl` when creating the PrismaClient:

```typescript
new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
})
```

### "Cannot find DATABASE_URL"

Ensure your `.env` file is in the project root and contains:

```env
DATABASE_URL="mysql://user:pass@host:3306/database"
```

### Migration from Prisma 6

If you have an existing Prisma 6 project:

1. Update `package.json` to Prisma 7
2. Remove `url = env("DATABASE_URL")` from `schema.prisma`
3. Update Prisma Client initialization to pass `datasourceUrl`
4. Run `npx prisma generate`

## References

- [Prisma 7 Upgrade Guide](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7)
- [Prisma 7 Release Notes](https://github.com/prisma/prisma/releases/tag/7.0.0)
- [Database Configuration](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections)
