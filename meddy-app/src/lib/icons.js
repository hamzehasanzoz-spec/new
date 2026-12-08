/**
 * أيقونات Lucide تُنشأ عبر React.forwardRef أو React.memo، أي أنها كائنات وليست دوال.
 * هذا الفحص يمنع تمرير كائن المكوّن كنص React (شاشة بيضاء).
 */
const COMPONENT_TAGS = new Set([
  Symbol.for('react.forward_ref'),
  Symbol.for('react.memo'),
  Symbol.for('react.lazy'),
]);

export function isIconComponent(icon) {
  if (typeof icon === 'function') return true;
  if (!icon || typeof icon !== 'object') return false;
  return COMPONENT_TAGS.has(icon.$$typeof);
}

export default isIconComponent;
