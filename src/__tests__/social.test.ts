import { afterEach, describe, expect, it, vi } from 'vitest';
import { SocialStore, type Author } from '../game/social';
import { NpcBrain, PERSONAS } from '../game/npcs';
import { newSave } from '../game/economy';
import { randomAvatar } from '../game/avatar';
import { sanitizeSocial } from '../net/types';

const me = { id: 'me1', name: 'Me', avatar: randomAvatar() };
const store = () => new SocialStore('test.' + Math.random(), me);
const bob: Author = { id: 'bob1', name: 'Bob', handle: '@Bob', kind: 'player' };

afterEach(() => vi.useRealTimers());

describe('social wire', () => {
  it('re-filters and re-stamps everything on receipt', () => {
    const p = sanitizeSocial({ t: 'post', id: 'p1', from: 'bob1', name: 'Bob', text: 'oi fuck off', ts: 9e15 })!;
    expect(p.t === 'post' && p.text).toBe('oi **** off');
    expect(p.t === 'post' && p.ts).toBeLessThanOrEqual(Date.now());
    expect(sanitizeSocial({ t: 'post', id: 'p1', from: 'bob1', text: '  ' })).toBeNull();
    expect(sanitizeSocial({ t: 'dm', id: 'd1', from: 'bob1', name: 'Bob', text: 'hi' })).toBeNull(); // no recipient
    expect(sanitizeSocial({ t: 'dm', id: 'd1', from: 'bob 1', to: 'me1', text: 'hi' })).toBeNull(); // bad id
    expect(sanitizeSocial({ t: 'nope', id: 'x', from: 'y' })).toBeNull();
  });
});

describe('SocialStore', () => {
  it('posts, rate-limits, likes', () => {
    const s = store();
    const sent: unknown[] = [];
    s.sender = (m) => sent.push(m);
    expect(s.post('Lovely weather')).toBeNull();
    expect(s.post('Again')).toMatch(/Easy/);
    expect(s.getSnapshot().posts[0].text).toBe('Lovely weather');
    expect(sent).toHaveLength(1);
    s.like(s.getSnapshot().posts[0].id);
    expect(s.getSnapshot().posts[0].likes).toBe(1);
  });
  it('only accepts DMs addressed to me, and honours mute and the DM toggle', () => {
    const s = store();
    s.receive({ t: 'dm', id: 'a', from: 'bob1', name: 'Bob', to: 'someone-else', text: 'psst', ts: 1 });
    expect(s.getSnapshot().threads).toHaveLength(0);
    s.receive({ t: 'dm', id: 'b', from: 'bob1', name: 'Bob', to: 'me1', text: 'alright?', ts: 1 });
    expect(s.getSnapshot().threads[0].msgs[0].text).toBe('alright?');
    expect(s.getSnapshot().dmUnread).toBe(1);
    s.mute('bob1');
    s.receive({ t: 'post', id: 'c', from: 'bob1', name: 'Bob', text: 'muted post', ts: 1 });
    expect(s.getSnapshot().posts).toHaveLength(0);
    expect(s.getSnapshot().threads).toHaveLength(0);
    s.unmute('bob1');
    s.setAllowDMs(false);
    s.receive({ t: 'dm', id: 'd', from: 'bob1', name: 'Bob', to: 'me1', text: 'again', ts: 1 });
    expect(s.getSnapshot().threads[0].msgs).toHaveLength(1);
  });
  it('sends DMs to players over the wire, but not to NPCs', () => {
    const s = store();
    const sent: { t: string; to?: string }[] = [];
    s.sender = (m) => sent.push(m);
    s.openThread(bob);
    expect(s.dm('bob1', 'hiya')).toBeNull();
    expect(sent).toEqual([expect.objectContaining({ t: 'dm', to: 'bob1' })]);
    s.openThread({ id: 'npc:nan', name: 'Nan', handle: '@Nan', kind: 'npc' });
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 5000);
    s.dm('npc:nan', 'hello Nan');
    expect(sent).toHaveLength(1);
  });
});

describe('NPC brain', () => {
  it('seeds a believable feed and a welcome DM', () => {
    const s = store();
    const b = new NpcBrain(s, newSave('Me', me.avatar));
    b.seed({ raining: true, hh: 9, dayIdx: 0, flags: {} });
    expect(s.getSnapshot().posts.length).toBeGreaterThanOrEqual(9);
    expect(s.getSnapshot().threads[0].msgs[0].text).toMatch(/Welcome to Peckwell/);
  });
  it('Big Tel can’t complain. Then complains.', () => {
    vi.useFakeTimers();
    const s = store();
    const b = new NpcBrain(s, newSave('Me', me.avatar));
    const tel = PERSONAS[0];
    const post = s.npcPost(b.author(tel), 'Can’t complain 👍');
    b.complain(post.id);
    vi.setSystemTime(Date.now() + 200_000);
    s.pump(Date.now());
    const replies = s.getSnapshot().posts.filter((p) => p.replyTo === post.id).reverse();
    expect(replies.every((r) => r.authorId === post.authorId)).toBe(true);
    expect(replies.length).toBeGreaterThanOrEqual(2);
    expect(replies.at(-1)!.text).toMatch(/apart from that, can.t complain/i);
  });
  it('replies to your posts and DMs (eventually)', () => {
    vi.useFakeTimers();
    const s = store();
    new NpcBrain(s, newSave('Me', me.avatar));
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    s.post('Is it me or is the 436 never on time');
    vi.setSystemTime(Date.now() + 60_000);
    s.pump(Date.now());
    const mine = s.getSnapshot().posts.find((p) => p.authorId === 'me1')!;
    expect(mine.likes).toBeGreaterThan(0);
    s.openThread({ id: 'sys:mum', name: 'Mum', handle: '@Mum', kind: 'system' });
    vi.setSystemTime(Date.now() + 5000);
    s.dm('sys:mum', 'hi mum');
    vi.setSystemTime(Date.now() + 60_000);
    s.pump(Date.now());
    const th = s.getSnapshot().threads.find((t) => t.peerId === 'sys:mum')!;
    expect(th.msgs.length).toBe(2);
    expect(th.msgs[1].text).toMatch(/Mum x|👍/);
    vi.restoreAllMocks();
  });
});

describe('Natter spaces + delete own post', () => {
  // node test env has no localStorage; SocialStore persists through it
  const backing = new Map<string, string>();
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => backing.get(k) ?? null,
    setItem: (k: string, v: string) => void backing.set(k, v),
    removeItem: (k: string) => void backing.delete(k),
  };

  it('a post with spaces survives composer -> store -> broadcast -> sanitize -> remote receive intact', () => {
    const mine = store();
    const sent: unknown[] = [];
    mine.sender = (m) => sent.push(m);
    expect(mine.post('Peckwell is online.')).toBeNull();
    expect(mine.getSnapshot().posts[0].text).toBe('Peckwell is online.');
    // over the wire and through the receiver's sanitiser, spaces intact
    const wire = sanitizeSocial(sent[0])!;
    expect(wire.t === 'post' && wire.text).toBe('Peckwell is online.');
    const remote = new SocialStore('test.' + Math.random(), { id: 'bob1', name: 'Bob', avatar: randomAvatar() });
    remote.receive(wire);
    expect(remote.getSnapshot().posts[0].text).toBe('Peckwell is online.');
    // replies and DMs keep their spaces too
    expect(sanitizeSocial({ t: 'dm', id: 'd1', from: 'bob1', name: 'Bob', to: 'me1', text: 'see you at the Rye' })!.t).toBe('dm');
    const dm = sanitizeSocial({ t: 'dm', id: 'd1', from: 'bob1', name: 'Bob', to: 'me1', text: 'see you at the Rye' })!;
    expect(dm.t === 'dm' && dm.text).toBe('see you at the Rye');
  });

  it('delete removes own post + its replies, broadcasts, and persists', () => {
    const key = 'test.delete.' + Math.random();
    const s = new SocialStore(key, me);
    const sent: { t: string; post?: string }[] = [];
    s.sender = (m) => sent.push(m as { t: string; post?: string });
    expect(s.post('Peckwell is online.')).toBeNull();
    const postId = s.getSnapshot().posts[0].id;
    // a reply from Bob and one from me, both under the post
    s.receive({ t: 'post', id: 'r1', from: 'bob1', name: 'Bob', text: 'welcome in', ts: Date.now(), replyTo: postId });
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 5000);
    expect(s.post('thanks all', postId)).toBeNull();
    vi.useRealTimers();
    expect(s.getSnapshot().posts).toHaveLength(3);
    expect(s.deletePost(postId)).toBe(true);
    expect(s.getSnapshot().posts).toHaveLength(0); // post and both replies gone
    expect(sent.at(-1)).toMatchObject({ t: 'delete', post: postId });
    s.persist();
    const reloaded = new SocialStore(key, me);
    expect(reloaded.getSnapshot().posts).toHaveLength(0);
  });

  it('cannot delete other people’s posts, locally or by wire', () => {
    const s = store();
    s.receive({ t: 'post', id: 'b1', from: 'bob1', name: 'Bob', text: 'Bob was here', ts: Date.now() });
    expect(s.deletePost('b1')).toBe(false);
    expect(s.getSnapshot().posts).toHaveLength(1);
    // a forged delete from someone who isn't the author is ignored
    s.receive({ t: 'delete', id: 'x1', from: 'mallory1', post: 'b1' });
    expect(s.getSnapshot().posts).toHaveLength(1);
    // the author's own delete is honoured, replies included
    s.receive({ t: 'post', id: 'r9', from: 'me-neighbour', name: 'Nia', text: 'hi Bob', ts: Date.now(), replyTo: 'b1' });
    s.receive({ t: 'delete', id: 'x2', from: 'bob1', post: 'b1' });
    expect(s.getSnapshot().posts).toHaveLength(0);
    // sanitize: delete needs a post id; unknown types still dropped (old clients ignore delete)
    expect(sanitizeSocial({ t: 'delete', id: 'x3', from: 'bob1', post: 'b1' })).toMatchObject({ t: 'delete', post: 'b1' });
    expect(sanitizeSocial({ t: 'delete', id: 'x3', from: 'bob1' })).toBeNull();
  });

  it('own reply can be deleted without touching the parent post', () => {
    const s = store();
    s.receive({ t: 'post', id: 'b1', from: 'bob1', name: 'Bob', text: 'Bob was here', ts: Date.now() });
    expect(s.post('typo reply', 'b1')).toBeNull();
    const replyId = s.getSnapshot().posts.find((p) => p.replyTo === 'b1')!.id;
    expect(s.deletePost(replyId)).toBe(true);
    expect(s.getSnapshot().posts.map((p) => p.id)).toEqual(['b1']);
  });
});
