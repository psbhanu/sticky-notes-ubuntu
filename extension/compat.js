// Differences between GNOME Shell versions, found by looking for each
// feature rather than by version number. Everything else in the extension
// uses APIs that exist from GNOME 42 on.

import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import GObject from 'gi://GObject';
import Meta from 'gi://Meta';
import St from 'gi://St';

export function hasProperty(klass, name) {
    try {
        return !!GObject.Object.find_property.call(klass, name);
    } catch {
        return name.replace(/-/g, '_') in klass.prototype;
    }
}

// GNOME 50 gives each actor its own pointer shape. Before that the shape is
// set for the whole display while the pointer is over the actor.
export const HAS_ACTOR_CURSOR = hasProperty(Clutter.Actor, 'cursor-type');

function metaCursor(...names) {
    for (const name of names) {
        if (Meta.Cursor[name] !== undefined)
            return Meta.Cursor[name];
    }
    return Meta.Cursor.DEFAULT;
}

// GNOME 49 renamed the display cursors after the CSS names; 42 to 48 use
// the older names.
export const Cursor = HAS_ACTOR_CURSOR
    ? {
        DEFAULT: Clutter.CursorType.DEFAULT,
        TEXT: Clutter.CursorType.TEXT,
        POINTER: Clutter.CursorType.POINTER,
        GRAB: Clutter.CursorType.GRAB,
        GRABBING: Clutter.CursorType.GRABBING,
        SE_RESIZE: Clutter.CursorType.SE_RESIZE,
    }
    : {
        DEFAULT: metaCursor('DEFAULT'),
        TEXT: metaCursor('TEXT', 'IBEAM'),
        POINTER: metaCursor('POINTER', 'POINTING_HAND'),
        GRAB: metaCursor('GRAB', 'MOVE_OR_RESIZE_WINDOW'),
        GRABBING: metaCursor('GRABBING', 'MOVE_OR_RESIZE_WINDOW'),
        SE_RESIZE: metaCursor('SE_RESIZE'),
    };

const actorCursors = new WeakMap();

// Constructor properties for an actor's pointer shape.
export function cursorProps(cursor) {
    if (HAS_ACTOR_CURSOR)
        return {cursor_type: cursor};
    return {};
}

export function setCursor(actor, cursor) {
    if (HAS_ACTOR_CURSOR) {
        if (actor.cursor_type !== cursor)
            actor.cursor_type = cursor;
    } else {
        actorCursors.set(actor, cursor);
    }
}

export function getCursor(actor) {
    if (HAS_ACTOR_CURSOR)
        return actor.cursor_type;
    return actorCursors.get(actor) ?? Cursor.DEFAULT;
}

// The shape for the whole stage, used while a drag holds the pointer.
// Returns the shape to put back afterwards.
export function setStageCursor(cursor) {
    if (HAS_ACTOR_CURSOR) {
        const previous = global.stage.cursor_type;
        global.stage.cursor_type = cursor;
        return previous;
    }
    global.display.set_cursor(cursor);
    return Cursor.DEFAULT;
}

// Before GNOME 50: shows the shape set with setCursor() for whichever actor
// inside `root` is under the pointer, and the default shape on leaving it.
export class HoverCursor {
    constructor(root) {
        this._root = root;
        this._shown = null;
        if (HAS_ACTOR_CURSOR)
            return;
        root.connectObject(
            'captured-event', (_actor, event) => {
                if (event.type() === Clutter.EventType.MOTION)
                    this._update(global.stage.get_event_actor(event));
                return Clutter.EVENT_PROPAGATE;
            },
            'leave-event', (_actor, event) => {
                const related = event.get_related();
                if (!related || !root.contains(related))
                    this._show(null);
                return Clutter.EVENT_PROPAGATE;
            },
            this);
    }

    // Applies a shape change for an actor the pointer is already over.
    refresh(actor) {
        if (!HAS_ACTOR_CURSOR && this._shown !== null)
            this._update(actor);
    }

    _update(actor) {
        while (actor && actor !== this._root && !actorCursors.has(actor))
            actor = actor.get_parent();
        this._show(actor ? getCursor(actor) : null);
    }

    _show(cursor) {
        if (cursor === this._shown)
            return;
        this._shown = cursor;
        global.display.set_cursor(cursor ?? Cursor.DEFAULT);
    }

    destroy() {
        if (HAS_ACTOR_CURSOR)
            return;
        this._show(null);
        this._root.disconnectObject(this);
        this._root = null;
    }
}

// St.BoxLayout gained `orientation` in GNOME 48; before that it is `vertical`.
const HAS_ORIENTATION = hasProperty(St.BoxLayout, 'orientation');

export function verticalProps() {
    if (HAS_ORIENTATION)
        return {orientation: Clutter.Orientation.VERTICAL};
    return {vertical: true};
}

// Text colors are Clutter.Color up to GNOME 46 and Cogl.Color from 47.
export function color4(r, g, b, a) {
    if (typeof Clutter.Color === 'function') {
        return new Clutter.Color({
            red: Math.round(r * 255),
            green: Math.round(g * 255),
            blue: Math.round(b * 255),
            alpha: Math.round(a * 255),
        });
    }
    const color = new Cogl.Color();
    color.init_from_4f(r, g, b, a);
    return color;
}

// Mutter 44 moved "run before the next frame" callbacks onto the compositor.
function laters() {
    const compositor = global.compositor;
    if (compositor && typeof compositor.get_laters === 'function')
        return compositor.get_laters();
    return null;
}

export function laterAdd(type, fn) {
    const list = laters();
    return list ? list.add(type, fn) : Meta.later_add(type, fn);
}

export function laterRemove(id) {
    const list = laters();
    if (list)
        list.remove(id);
    else
        Meta.later_remove(id);
}

// Skips layout of an actor whose children place themselves. Not in GNOME 46 and earlier.
export function setNoLayout(actor) {
    if (typeof actor.set_no_layout === 'function')
        actor.set_no_layout(true);
}

// Gesture and key-controller classes exist only in newer Mutter.
export const HAS_CLICK_GESTURE = typeof Clutter.ClickGesture === 'function';
export const HAS_KEY_CONTROLLER = typeof Clutter.KeyController === 'function';
