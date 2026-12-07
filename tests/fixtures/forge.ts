/**
 * For tests that must hand the app a value its types would refuse, as a bug, a damaged disk or a newer
 * version would. The type guard below is a deliberate lie, kept here so it is used only by tests.
 */

function isForged<T>(_value: unknown, _like: T): _value is T {
  return true;
}

/** `value`, typed like `like` without any check: only for showing that a runtime check refuses it. */
export function forge<T>(value: unknown, like: T): T {
  if (isForged(value, like)) return value;
  throw new Error('unreachable');
}
