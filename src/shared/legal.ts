// Privacy policy and terms: where they live and the short version shown in the game ("?" → Privacy).
// The full texts are docs/legal/*.md (English and French), published as wiki pages of the subreddit; the
// links below are what the game and the app listing point to. Keep the summary, the full texts and the code
// in step: legal.test.ts checks the facts that come from code (retention, deletion).
import { BUG_TTL_DAYS } from './bugs';

export const LEGAL_UPDATED = '29 November 2026';
export const SUBREDDIT = 'all_roads_to_rome_dev';
export const PRIVACY_URL = `https://www.reddit.com/r/${SUBREDDIT}/wiki/index/privacy`;
export const TERMS_URL = `https://www.reddit.com/r/${SUBREDDIT}/wiki/index/terms`;
export const CONTACT = `a message to the moderators of r/${SUBREDDIT} (modmail)`;

/** The in-game summary: [heading, text] pairs, plain text (the client escapes nothing: keep it free of markup). */
export const PRIVACY_SUMMARY: Array<[string, string]> = [
  ['What the game keeps', 'Under your Reddit username: your campaigns (moves and scores), practice and skirmish runs, streak, honours, your vote, the rivals you follow and who follows you, and the rivals you challenged. No email, real name, location or payment details, and no trackers of our own.'],
  ['Who sees it', 'Other players see your username, scores, ranks, honours and flair; rivals who finished the same day can replay your moves. Moderators see play statistics and bug reports. Everything is stored on Reddit\'s servers; nothing is sold or shared.'],
  ['On Reddit, as you', 'Only when you act: the game sets your flair here, posts your result comment when you share, and subscribes you when you join. It also sends Reddit game-progress events (start, turns, finish, score).'],
  ['How long', `Game records are kept while the game runs, so boards and streaks work. Bug reports: ${BUG_TTL_DAYS} days. Your avatar link: one day.`],
  ['Your rights', `"Delete my data" below erases all of it now, including your places on past boards. For a copy of your data, a correction, or if you delete your Reddit account, send ${CONTACT}. You may also complain to the CNIL (France) or your local authority.`],
];
