// Returns a copy of a list where one item has moved to a new position.
//
// moveItem(["a", "b", "c", "d"], 0, 2)  gives  ["b", "c", "a", "d"]
//
// The original list is never changed. React needs a NEW list to notice that
// something changed, so every update in this app builds a fresh one.
export function moveItem<Item> (
    items: Item[],
    fromIndex: number,
    toIndex: number,
): Item[] {
    const isOutsideTheList =
        fromIndex < 0 ||
        fromIndex >= items.length ||
        toIndex < 0 ||
        toIndex >= items.length;

    if (isOutsideTheList || fromIndex === toIndex) {
        return items;
    }

    const reorderedItems = [...items];

    // splice(position, 1) cuts one item out and returns it in a list
    const [movedItem] = reorderedItems.splice(fromIndex, 1);

    // splice(position, 0, item) puts an item in without removing anything
    reorderedItems.splice(toIndex, 0, movedItem);

    return reorderedItems;
}