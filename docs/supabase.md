# Setting up the database

Ajar works without a server. With a free Supabase project it also gets doors that open from every device, families and classes, the bell on the phone, the list of the day and the live town.

## 1. The project

1. Make a project on supabase.com.
2. **Authentication → Sign In / Providers**: switch **Allow anonymous sign-ins** on. Under **Email**, switch **Confirm email** off, because Ajar sends no mail.
3. **Realtime → Settings**: leave **Allow public access** on, as it is in a new project. The live town needs it for guests.
4. **SQL Editor**: paste [`supabase/schema.sql`](../supabase/schema.sql) and press **Run**. The last line of the answer says `Ajar is ready`.
5. **Settings → API Keys**: copy the **Project URL** and the **publishable** key into [`src/account/config.js`](../src/account/config.js). Both are public by design. What a browser may read is decided by the rules in the database.

6. `node tools/check-base.mjs` tries to break in: a guest and two strangers against each other. It deletes everybody it creates.

The **secret** key and the password of the database never go into the code, a chat or a commit.

## 2. The bell

1. Run `node tools/push-keys.mjs`. It prints two lines for step 4. The public key goes into `config.js` as `PUSH_KEY`.
2. **Edge Functions → Deploy a new function**, name `bell`, with the three files of [`supabase/functions/bell`](../supabase/functions/bell). Then switch **Verify JWT with legacy secret** off in its settings: the function checks its own secret.
3. **SQL Editor**: put the address of your project into the first line of [`supabase/bell.sql`](../supabase/bell.sql) and run it. The answer is the value for `BELL_SECRET`.
4. **Edge Functions → Secrets**: paste the two lines of step 1 into the first field, and add `BELL_SECRET`.
5. Open `/door/` on your phone, switch the bell on and press **Let me hear it**. It rings within a minute.

## 3. Without a project

`npm run try` builds the pages against a stand-in for the database that lives in memory (`tools/fake-base.mjs`), and opens them on http://localhost:54330. `node tools/try-accounts.mjs` then walks two people and three browsers through everything once.

## What is stored

| Table | What | Who can read it |
|---|---|---|
| `profiles` | first name, nickname, drawn face, pins | you; your family sees name and face, a class only the nickname and face |
| `homes` | rooms, answers, diary, but only after "Carry my home to my other devices" | you |
| `groups`, `members` | families and classes | their members; the code only the owner |
| `airings` | room, hour, kind of airing, CO₂ reading | you and the group it was made for |
| `bells`, `pushes` | hour and room of the next rings, the address of your phone | you |
| `scores` | points of one day | everybody, under a nickname |

"Delete everything" on the doormat removes all of it at once.

A free project falls asleep after about a week without visitors. The action that prepares the feeds four times a day asks it for a sign of life.
