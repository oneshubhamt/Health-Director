/**
 * The device id: one per installation of the app, made at its first start and never changed. It keys
 * every version vector (DATA §2) and names this device to the person's others when sync arrives.
 *
 * Its form is Study Director's (`DEVICE_ID_PATTERN` in `contracts/canonical-identities.ts`):
 * `inst_<type>_<browser>_<first use>_<random>`, so a device can be named ("iPhone · Safari") from its
 * id alone, with nothing typed and nothing else stored. What the device is comes from the browser's own
 * description, read once when the id is made; the moment and the random part are passed in (rule 1).
 */

import { DEVICE_ID_PATTERN } from '../../contracts/canonical-identities.ts';
import { isOneOf } from './choices.ts';
import { guarded } from './codec.ts';

export const DEVICE_TYPES = ['iphone', 'ipad', 'android', 'windows', 'mac', 'chromeos', 'linux', 'device'] as const;
export const BROWSERS = ['safari', 'chrome', 'edge', 'firefox', 'opera', 'samsung', 'browser'] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];
export type BrowserType = (typeof BROWSERS)[number];

declare const DEVICE_ID: unique symbol;
export type DeviceId = string & { readonly [DEVICE_ID]: true };

export function isDeviceId(value: unknown): value is DeviceId {
  if (typeof value !== 'string' || !DEVICE_ID_PATTERN.test(value)) return false;
  const [, type, browser] = value.split('_');
  return isOneOf(DEVICE_TYPES, type) && isOneOf(BROWSERS, browser);
}

export const DEVICE_ID_CODEC = guarded(isDeviceId, 'is not a device id');

/** What the browser says about itself, as `navigator` gives it. */
export interface DeviceSelfDescription {
  readonly userAgent: string;
  /** `navigator.userAgentData.platform` where there is one, else `navigator.platform`. */
  readonly platform: string;
  readonly maxTouchPoints: number;
}

export interface DeviceDescription {
  readonly type: DeviceType;
  readonly browser: BrowserType;
}

/** What kind of device and browser this is. Some iPads report themselves as a Mac; a touch screen tells them apart. */
export function describeDevice({ userAgent: ua, platform, maxTouchPoints }: DeviceSelfDescription): DeviceDescription {
  const type: DeviceType = /iPhone|iPod/u.test(ua)
    ? 'iphone'
    : /iPad/u.test(ua) || (/Macintosh/u.test(ua) && maxTouchPoints > 1)
      ? 'ipad'
      : /Android/u.test(ua)
        ? 'android'
        : /CrOS/u.test(ua)
          ? 'chromeos'
          : /Windows/u.test(ua) || platform.startsWith('Win')
            ? 'windows'
            : /Macintosh|Mac OS X/u.test(ua) || platform.startsWith('Mac')
              ? 'mac'
              : /Linux/u.test(ua) || /Linux/u.test(platform)
                ? 'linux'
                : 'device';
  const browser: BrowserType = /SamsungBrowser/u.test(ua)
    ? 'samsung'
    : /Edg(?:e|A|iOS)?\//u.test(ua)
      ? 'edge'
      : /OPR\/|Opera/u.test(ua)
        ? 'opera'
        : /Firefox\/|FxiOS/u.test(ua)
          ? 'firefox'
          : /Chrome\/|CriOS|Chromium/u.test(ua)
            ? 'chrome'
            : /Safari\//u.test(ua)
              ? 'safari'
              : 'browser';
  return { type, browser };
}

/** Makes a device id from what the device is, the moment of first use and eight random hex digits. */
export function makeDeviceId(description: DeviceDescription, firstUse: Temporal.Instant, random: string): DeviceId {
  const id = `inst_${description.type}_${description.browser}_${firstUse.epochMilliseconds.toString(36)}_${random}`;
  if (!isDeviceId(id)) throw new RangeError('A device id needs a moment after 1970 and eight lowercase hex digits.');
  return id;
}
