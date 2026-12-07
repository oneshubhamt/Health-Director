import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DATABASES } from '../../contracts/canonical-identities.ts';
import { isProfileId, makeProfileId } from './profile-id.ts';

describe('profile ids', () => {
  it('accepts the form prof_<name>_<time>_<random>', () => {
    for (const id of [
      'prof_maa_miw2k7c0_3f9c2b1e',
      'prof_friend_mivq3k2a_0a1b2c3d',
      'prof_p_000000_00000000',
      'prof_shubham2_lxyz9a8b7c6d_ffffffff',
    ]) {
      assert.equal(isProfileId(id), true, id);
    }
  });

  it('refuses anything else: a part missing, out of bounds, or in the wrong letters', () => {
    for (const id of [
      'prof_maa_miw2k7c0',
      'maa_miw2k7c0_3f9c2b1e',
      'prof__miw2k7c0_3f9c2b1e',
      `prof_${'a'.repeat(25)}_miw2k7c0_3f9c2b1e`,
      'prof_maa_miw2k_3f9c2b1e',
      'prof_maa_miw2k7c0abcd1_3f9c2b1e',
      'prof_maa_miw2k7c0_3f9c2b1',
      'prof_maa_miw2k7c0_3f9c2b1e0',
      'prof_maa_miw2k7c0_3F9C2B1E',
      'prof_Maa_miw2k7c0_3f9c2b1e',
      'prof_माँ_miw2k7c0_3f9c2b1e',
      'prof_maa_miw2k7c0_3f9c2b1g',
      ' prof_maa_miw2k7c0_3f9c2b1e',
      'prof_maa_miw2k7c0_3f9c2b1e\n',
      'prof_maa~x_miw2k7c0_3f9c2b1e',
      '',
    ]) {
      assert.equal(isProfileId(id), false, JSON.stringify(id));
    }
    for (const [index, value] of [null, undefined, 42, {}, ['prof_maa_miw2k7c0_3f9c2b1e']].entries()) {
      assert.equal(isProfileId(value), false, `non-string ${String(index)}`);
    }
  });

  it('keeps a person database name short: at most 51 characters of id', () => {
    const longest = `prof_${'z'.repeat(24)}_${'z'.repeat(12)}_${'f'.repeat(8)}`;
    assert.equal(isProfileId(longest), true);
    assert.equal(longest.length, 51);
    assert.equal(`${DATABASES.person.name}${longest}`.length, 60);
  });
});

describe('making a profile id', () => {
  const made = Temporal.Instant.from('2026-12-07T05:30:00Z');

  it('takes the plain letters of the name, the moment in base 36 and the random part', () => {
    assert.equal(makeProfileId('Maa', made, '3f9c2b1e'), `prof_maa_${made.epochMilliseconds.toString(36)}_3f9c2b1e`);
    assert.equal(makeProfileId('Shubham T.', made, '3f9c2b1e').split('_')[1], 'shubhamt');
    assert.equal(makeProfileId('José', made, '3f9c2b1e').split('_')[1], 'jose');
    assert.equal(makeProfileId('माँ', made, '3f9c2b1e').split('_')[1], 'profile');
    assert.equal(makeProfileId('A'.repeat(40), made, '3f9c2b1e').split('_')[1]?.length, 24);
  });

  it('always makes an id the check accepts, or refuses', () => {
    assert.ok(isProfileId(makeProfileId('Maa', made, '3f9c2b1e')));
    assert.throws(() => makeProfileId('Maa', made, 'XYZ'), RangeError);
    assert.throws(() => makeProfileId('Maa', Temporal.Instant.from('1960-01-01T00:00:00Z'), '3f9c2b1e'), RangeError);
  });
});
