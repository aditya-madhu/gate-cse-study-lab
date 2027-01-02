// @ts-check
// Pure validation at the file and local-storage boundaries. No browser dependencies.
const StudyContracts = (() => {
  /** @param {unknown} value */
  function timestamp(value) {
    return typeof value === 'number' && Number.isFinite(new Date(value).getTime());
  }

  /** @param {unknown} value */
  function nonempty(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  /**
   * @param {unknown} raw
   * @param {number} number
   * @param {boolean} aimt
   */
  function bankRow(raw, number, aimt) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    const row = /** @type {Record<string, unknown>} */ (raw);
    const {kind, options} = row;
    if (row.n !== number || typeof kind !== 'string' ||
        !['MCQ', 'MSQ', 'NAT', 'Self-check'].includes(kind)) return false;
    if (![row.text, row.solution, row.answer, row.key, row.topic, row.lecture].every(nonempty)) return false;
    if (aimt && !nonempty(row.figure)) return false;
    if (row.diagram != null && (!nonempty(row.diagram) || !nonempty(row.diagramAlt))) return false;
    if (row.context != null && typeof row.context !== 'string') return false;
    if (options != null && (!Array.isArray(options) || options.length < 2 ||
        options.length > 5 || !options.every(nonempty))) return false;
    // The catalog owns identity and collection membership.
    return !['id', 'bank', 'aimt', 'subject', 'sourceId'].some(key => Object.hasOwn(row, key));
  }

  /** @param {{date:string,id:string}} a @param {{date:string,id:string}} b */
  function compareAttempts(a, b) {
    return Date.parse(a.date) - Date.parse(b.date) || a.id.localeCompare(b.id);
  }
  return {timestamp, bankRow, compareAttempts};
})();
