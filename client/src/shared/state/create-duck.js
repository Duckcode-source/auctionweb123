/**
 * Tạo action/reducer/selector có tên riêng để các tính năng không phải lặp lại thao tác đổi
 * trường.
 */
export function createDuck(namespace) {
  const changed = namespace + "/fieldChanged";
  const actions = {
    setField: (field, value) => ({ type: changed, payload: { field, value } }),
  };
  function reducer(state, action) {
    if (action.type !== changed) return state;
    const { field, value } = action.payload;
    return {
      ...state,
      [field]: typeof value === "function" ? value(state[field]) : value,
    };
  }
  return { actions, reducer, selectors: { field: (state, key) => state[key] } };
}
