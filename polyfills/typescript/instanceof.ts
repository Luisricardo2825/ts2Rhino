export function _instanceof(left: any, right: any) {
  try {
    if (
      right != null &&
      typeof Symbol !== "undefined" &&
      right[Symbol.hasInstance]
    ) {
      return !!right[Symbol.hasInstance](left);
    } else {
      return left instanceof right;
    }
  } catch (e) {
    return left instanceof right;
  }
}
