import { Alert, Linking } from 'react-native';
import TOPICS from './data.json';

export { TOPICS };

export const PLATFORMS = {
  L: { name: 'LeetCode', color: '#FFA116', url: (s) => `https://leetcode.com/problems/${s}/`, profile: (h) => `https://leetcode.com/u/${h}/` },
  F: { name: 'Codeforces', color: '#1F8ACB', url: (s) => { const [, c, i] = s.match(/^(\d+)(.+)$/); return `https://codeforces.com/problemset/problem/${c}/${i}`; }, profile: (h) => `https://codeforces.com/profile/${h}` },
  C: { name: 'CodeChef', color: '#5B4638', url: (s) => `https://www.codechef.com/problems/${s}`, profile: (h) => `https://www.codechef.com/users/${h}` },
  R: { name: 'HackerRank', color: '#00A84F', url: (s) => `https://www.hackerrank.com/challenges/${s}/problem`, profile: (h) => `https://www.hackerrank.com/profile/${h}` },
  E: { name: 'HackerEarth', color: '#2C3454', url: (s) => `https://www.hackerearth.com/practice/${s}/`, profile: (h) => `https://www.hackerearth.com/@${h}/` },
};

export const LEVELS = ['Easy', 'Medium', 'Hard'];
export const DAY = 864e5;
export const key = (p) => `${p[0]}:${p[1]}`;
export const ALL = TOPICS.flatMap((t) => t.p.map((p) => ({ p, topic: t.n })));
export const BY_KEY = new Map(ALL.map((x) => [key(x.p), x]));
export const openUrl = (url) => Linking.openURL(url).catch(() => Alert.alert('Could not open the link', url));
