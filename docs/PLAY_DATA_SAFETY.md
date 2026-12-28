# Google Play: what to enter in the Data safety form

Written 2026-12-28 from what the code sends, against Google's page
[Provide information for Google Play's Data safety section](https://support.google.com/googleplay/android-developer/answer/10787469).
**A draft for the owner, not legal advice.** The owner checks and enters it in the Play Console, and changes it whenever the app sends something new.

"Collected" means it leaves the phone. "Optional" means people can use the app without giving it. RozFit works without an account, so
everything tied to an account is optional.

## The general questions
| Question | Answer |
| --- | --- |
| Does the app collect or share user data? | Yes |
| Is all of it encrypted in transit? | Yes (HTTPS everywhere) |
| Can people ask for their data to be deleted? | Yes: in Settings → Account, or on the web at `/delete-account` |

## Data types
"Shared" is Yes only for what Rozi AI sends to Groq and Google Gemini. Supabase, Vercel and the notification services work for RozFit
(service providers), and chats go to friends because the person sends them: Google's page does not count those as sharing.

| Google's data type | What it is in RozFit | Collected | Shared | Optional | Purpose |
| --- | --- | --- | --- | --- | --- |
| Name | First name | Yes | No | Yes | App functionality, account management |
| Email address | Sign-in | Yes | No | Yes | Account management |
| User IDs | The account's number | Yes | No | Yes | Account management |
| Other info (personal) | Date of birth; sex and the “why”, if given. Rozi AI gets the age | Yes | Yes | Yes | App functionality, personalization |
| Health info | Height, weight, BMI, soreness and pain in check-ins. Rozi AI gets height and weight | Yes | Yes | Yes | App functionality, personalization |
| Fitness info | Plan, workouts, sets, yoga, water, goals | Yes | Yes | Yes | App functionality, personalization |
| Other in-app messages | Chats with friends and trainers; questions to Rozi AI | Yes | Yes | Yes | App functionality |
| Photos | A profile picture, if added | Yes | No | Yes | App functionality |
| Other user-generated content | Workout notes, routines, reasons for a missed day, things Rozi remembers, reports of a message or answer | Yes | Yes | Yes | App functionality; fraud prevention, security and compliance (reports) |
| Other actions | Nudges to friends, challenges joined, friend requests | Yes | No | Yes | App functionality |
| Crash logs | Error reports (below) | Yes | No | **No** | Analytics (finding faults) |
| Device or other IDs | The address for reminders, if turned on | Yes | No | Yes | App functionality, developer communications |

**Answer No** to location, phone number, address, financial info, SMS and email content, videos, sound recordings, files, calendar, contacts,
app interactions (RozFit does not count visits or taps), installed apps, web history, in-app search history, diagnostics and advertising. RozFit has no adverts and no tracking.

- **Why "Shared" is Yes for Rozi AI:** the AI companies may keep questions to improve their own service. People do agree first, on a card
  that says so, and Google's page has an exemption for that. Saying Yes is the careful answer. With a paid AI contract that forbids it, this can become No.
- **Not declared, because it never leaves the phone:** "I'm pregnant", "I have a health condition", the doctor's answer and the gentle-plan choice.

## Error reports in detail
Sent to RozFit's own server when the app breaks, with or without an account; there is no switch to turn them off, so not optional.
What is in one: the page's pattern (`/people/[id]`, never whose), the kind of error, up to three places in RozFit's own code, the app version,
the system and browser with their main version ("Android 15", "Chrome 143"), and the time. Not in one: the error's own text, web address,
account, phone model. The internet address is not stored in the report; Vercel, the host, sees it like for every web request.
Deleted after 30 days. Code: `src/lib/error-report.ts`; table: `supabase/migrations/20261228150000_app_error_reports.sql`.

## Still needed before the form can be sent
- The owner's legal name, country and contact email in `src/lib/app-info.ts`: the privacy page stays hidden until then, and the form needs its address.
- A lawyer's read of Privacy and Terms.
- The Play Console may ask more than the page above covers, such as a health-apps declaration and the account-deletion link (`/delete-account`). Check when the app is created there.
