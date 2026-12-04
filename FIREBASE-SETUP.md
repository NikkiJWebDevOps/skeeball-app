# Firebase setup (one time, about 10 minutes)

Firebase is the free online database that carries scores from the phones to the TV.
You only need a Google account.

## 1. Create the project

1. Go to **https://console.firebase.google.com** and sign in.
2. Click **Create a project** (or **Add project**).
3. Name it something like `skeeball-live` → Continue.
4. Google Analytics: turn it **off** (not needed) → **Create project**.

## 2. Turn on the Realtime Database

1. In the left menu: **Build → Realtime Database** → **Create Database**.
2. Location: **United States** → Next.
3. Choose **Start in locked mode** → **Enable**.
4. At the top of the database page you'll see a link like
   `https://skeeball-live-default-rtdb.firebaseio.com/`. That's your **databaseURL**. Keep it handy.

## 3. Paste in the rules

Still on the Realtime Database page, open the **Rules** tab, replace everything with this and click **Publish**:

```json
{
  "rules": {
    "nights": {
      ".read": true,
      "$night": {
        "$team": {
          ".write": "$night.matches(/^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/)",
          ".validate": "newData.hasChildren(['team', 'players', 'status']) && newData.child('team').val() === $team"
        }
      }
    },
    "nightList": {
      ".read": true,
      "$night": {
        ".write": "$night.matches(/^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/)",
        ".validate": "newData.isBoolean()"
      }
    },
    "rosters": {
      ".read": true,
      "$team": { ".write": true }
    }
  }
}
```

What these do: anyone can read scores (the TV needs that), and writes are only allowed in the right places and the right shape. Nothing else in the database can be touched.

## 4. Connect the app

1. Click the ⚙️ gear next to **Project Overview** → **Project settings**.
2. Scroll to **Your apps** → click the **`</>`** (Web) icon.
3. Nickname: `skeeball-web`. Leave "Firebase Hosting" **unchecked** → **Register app**.
4. You'll see a block of code with `const firebaseConfig = { ... }`. Copy these values into the `firebase:` section of **`shared/config.js`**:

```js
firebase: {
  apiKey: "AIza....",
  authDomain: "skeeball-live.firebaseapp.com",
  databaseURL: "https://skeeball-live-default-rtdb.firebaseio.com",
  projectId: "skeeball-live",
  appId: "1:1234567890:web:abc123"
},
```

If `databaseURL` isn't in Firebase's snippet, use the link from step 2.4 (without the `/` at the end).

5. Save, refresh the page, and the yellow 🧪 TEST MODE bar disappears. You're live!

## 5. Test it for real

Open the score page on your phone and the TV page on your laptop (from GitHub Pages or Live Server). Type a score on the phone. It should appear on the laptop in a second or two.

## Free plan limits

The free "Spark" plan allows 100 people connected at once and 1 GB of stored data. A league night uses a tiny fraction of that.
