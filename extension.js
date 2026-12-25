// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// 应用格线根据图标位置绘制，使外围与中间格子等宽等高。

import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import Gio from 'gi://Gio';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const THEME_NAMES = ['Cream-Chocolate', 'Cream-Chocolate-Dark'];
const USER_THEMES = 'user-theme@gnome-shell-extensions.gcampax.github.com';
const FULL_CELL_HOVER = 'cream-chocolate-full-cell-hover';
const DEFAULT_SHADOW_COLOR = 'rgba(0, 0, 0, 0.4)';

export default class CreamChocolateGrid extends Extension {
    enable() {
        this._moveToEndOfExtensionList();
        this._grids = new Map();
        this._shadowOwner = new St.Widget();
        this._shadowedIcons = new Map();
        this._iconSources = new Set();
        this._dashBox = null;
        this._gridSettings = this.getSettings();
        this._appearanceChangedId = this._gridSettings.connect('changed', () => this._updateAppearance());
        this._updateAppearance();

        const userThemes = Main.extensionManager.lookup(USER_THEMES);
        const schemas = Gio.SettingsSchemaSource.get_default();
        const localSchemas = userThemes?.dir.get_child('schemas');
        const schemaSource = localSchemas?.get_child('gschemas.compiled').query_exists(null)
            ? Gio.SettingsSchemaSource.new_from_directory(localSchemas.get_path(), schemas, false)
            : schemas;
        const schema = schemaSource.lookup('org.gnome.shell.extensions.user-theme', true);
        if (!schema)
            return;

        this._shellTheme = new Gio.Settings({settings_schema: schema});
        this._themeChangedId = this._shellTheme.connect('changed::name', () => this._updateGrids());
        this._showingId = Main.overview.connect('showing', () => this._updateGrids());
        this._updateGrids();
    }

    disable() {
        this._gridSettings.disconnect(this._appearanceChangedId);
        this._gridSettings = null;
        if (this._shellTheme) {
            this._shellTheme.disconnect(this._themeChangedId);
            Main.overview.disconnect(this._showingId);
            this._shellTheme = null;
        }
        this._clearGrids();
        this._shadowOwner.destroy();
        this._shadowOwner = null;
    }

    // Shell 按扩展表顺序加载各扩展的样式表，后加载的会盖掉先加载的。
    // Window List 的样式表写死了一套灰阶，本扩展的 stylesheet-*.css 必须排在它后面，
    // 否则覆盖不生效；把自己挪到扩展表末尾再重载一次主题。
    _moveToEndOfExtensionList() {
        const extensions = Main.extensionManager?._extensions;
        const self = extensions?.get?.(this.uuid);
        if (!self) {
            log('cream-chocolate: 拿不到扩展表，样式表顺序无法调整');
            return;
        }
        extensions.delete(this.uuid);
        extensions.set(this.uuid, self);
        log(`cream-chocolate: 已排到扩展表末尾，尾部顺序 ${[...extensions.keys()].slice(-3).join(' | ')}`);
        try {
            Main.loadTheme();
        } catch (e) {
            logError(e);
        }
    }

    _updateAppearance() {
        const colorSetting = this._gridSettings.get_string('line-color');
        const [hasColor, color] = Cogl.Color.from_string(colorSetting);
        this._appearance = {
            color: hasColor ? color : null,
            overhang: this._gridSettings.get_int('line-overhang'),
        };
        const shadowSize = this._gridSettings.get_int('icon-shadow-size');
        const customColor = this._gridSettings.get_string('icon-shadow-color');
        const [hasShadowColor] = Cogl.Color.from_string(customColor);
        const shadowColor = hasShadowColor ? customColor : DEFAULT_SHADOW_COLOR;
        this._iconShadow = this._gridSettings.get_boolean('icon-shadow')
            ? `icon-shadow: 0 ${Math.round(shadowSize / 2)}px ${shadowSize}px ${shadowColor};`
            : null;
        this._updateIconShadows();
        for (const area of this._grids.values())
            area.queue_repaint();
    }

    _clearGrids() {
        for (const [view, area] of this._grids) {
            view.remove_style_class_name(FULL_CELL_HOVER);
            area.destroy();
        }
        this._clearShadows();
    }

    // icon-shadow 不会从父节点继承，需要直接加在 St.Icon 上。
    _shadowIcon(actor) {
        if (actor instanceof St.Icon) {
            if (this._shadowedIcons.has(actor))
                return;

            // 记录图标原有的内联样式，停用或关闭阴影时恢复。
            this._shadowedIcons.set(actor, actor.get_style() ?? '');
            this._applyIconShadow(actor);
            actor.connectObject('destroy', () => this._shadowedIcons.delete(actor), this._shadowOwner);
            return;
        }
        for (let child = actor.get_first_child(); child; child = child.get_next_sibling())
            this._shadowIcon(child);
    }

    _applyIconShadow(icon) {
        const original = this._shadowedIcons.get(icon) ?? '';
        if (!this._iconShadow) {
            icon.set_style(original);
            return;
        }
        icon.set_style(original
            ? `${original} ${this._iconShadow}`
            : this._iconShadow);
    }

    _updateIconShadows() {
        for (const icon of this._shadowedIcons.keys())
            this._applyIconShadow(icon);
    }

    _shadowIconSource(source) {
        if (!source?._iconBin || this._iconSources.has(source))
            return;

        this._iconSources.add(source);
        this._shadowIcon(source);
        source.connectObject('destroy', () => this._iconSources.delete(source), this._shadowOwner);
        // 图标在尺寸变化或文件夹内容更新时会重建，重建后重新加阴影。
        source._iconBin.connectObject('child-added',
            (_bin, icon) => this._shadowIcon(icon), this._shadowOwner);
    }

    _clearShadows() {
        for (const [icon, original] of this._shadowedIcons)
            icon.set_style(original);
        this._shadowedIcons.clear();

        for (const source of this._iconSources) {
            source._iconBin?.disconnectObject(this._shadowOwner);
            source.disconnectObject(this._shadowOwner);
        }
        this._iconSources.clear();

        this._dashBox?.disconnectObject(this._shadowOwner);
        this._dashBox = null;
    }

    _addDash(dash) {
        if (!dash?._box || this._dashBox === dash._box)
            return;

        this._dashBox = dash._box;
        const watchItem = item => this._shadowIconSource(item.child?.icon);
        for (const item of dash._box.get_children())
            watchItem(item);
        dash._box.connectObject('child-added', (_box, item) => watchItem(item), this._shadowOwner);
    }

    _updateGrids() {
        if (!THEME_NAMES.includes(this._shellTheme.get_string('name'))) {
            this._clearGrids();
            return;
        }

        const controls = Main.overview._overview?.controls;
        this._addDash(controls?.dash);

        const appDisplay = controls?.appDisplay;
        if (!appDisplay || this._grids.has(appDisplay))
            return;

        const area = this._addGrid(appDisplay, () => !appDisplay._displayingDialog);
        const addFolderGrid = tile => {
            if (tile.view?._grid)
                this._addGrid(tile.view);
        };
        appDisplay._grid.connectObject('child-added', (_grid, tile) => addFolderGrid(tile), area);
        for (const tile of appDisplay._grid.get_children())
            addFolderGrid(tile);
    }

    _addGrid(view, showHover = () => true) {
        if (this._grids.has(view))
            return this._grids.get(view);

        const grid = view._grid;
        const scrollView = view._scrollView;
        const area = new St.DrawingArea({
            style_class: 'cream-chocolate-app-grid',
            x_expand: true,
            y_expand: true,
            reactive: false,
        });
        const highlights = new Map();
        view.insert_child_below(area, view._box);
        view.add_style_class_name(FULL_CELL_HOVER);
        this._grids.set(view, area);

        const repaint = () => area.queue_repaint();
        const watchTile = tile => {
            if (highlights.has(tile) || !tile.has_style_class_name?.('overview-tile'))
                return;

            this._shadowIconSource(tile.icon);

            const strength = () => tile.hover ? (tile.pressed ? 2 : 1) : 0;
            const fade = new St.Adjustment({actor: area, upper: 2, value: strength()});
            const update = () => fade.ease(strength(), {
                duration: area.mapped ? area.get_theme_node().get_transition_duration() : 0,
                mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            });
            highlights.set(tile, fade);
            fade.connectObject('notify::value', repaint, area);
            tile.connectObject('notify::hover', update, 'notify::pressed', update, area);
        };
        const unwatchTile = tile => {
            const fade = highlights.get(tile);
            if (!fade)
                return;

            tile.disconnectObject(area);
            fade.disconnectObject(area);
            fade.remove_transition('value');
            highlights.delete(tile);
        };

        grid.connectObject(
            'notify::allocation', repaint,
            'pages-changed', repaint,
            'child-added', (_grid, tile) => { watchTile(tile); repaint(); },
            'child-removed', (_grid, tile) => { unwatchTile(tile); repaint(); },
            area);
        grid.layout_manager.connectObject(
            'notify::icon-size', repaint,
            'notify::page-padding', repaint,
            area);
        scrollView.connectObject('notify::allocation', repaint, area);
        scrollView.hadjustment.connectObject('notify::value', repaint, area);
        area.connect('style-changed', repaint);
        area.connect('repaint', () =>
            drawGrid(area, grid, scrollView, showHover() ? highlights : null, this._appearance));
        area.connect('destroy', () => {
            for (const fade of highlights.values())
                fade.remove_transition('value');
            highlights.clear();
            this._grids.delete(view);
        });
        for (const tile of grid.get_children())
            watchTile(tile);
        return area;
    }
}

function drawGrid(area, grid, scrollView, highlights, appearance) {
    const cr = area.get_context();
    try {
        const [width, height] = area.get_surface_size();
        const [stageWidth, stageHeight] = area.get_transformed_size();
        if (!grid.nPages || width <= 1 || height <= 1 || stageWidth <= 0 || stageHeight <= 0)
            return;

        const [stageX, stageY] = area.get_transformed_position();
        const [gridX, gridY] = grid.get_transformed_position();
        const [viewportX, viewportY] = scrollView.get_transformed_position();
        const [viewportWidth, viewportHeight] = scrollView.get_transformed_size();
        const scaleX = width / area.width;
        const scaleY = height / area.height;
        const projectX = x => (x - stageX) * width / stageWidth;
        const projectY = y => (y - stageY) * height / stageHeight;
        const clipLeft = projectX(viewportX);
        const clipRight = projectX(viewportX + viewportWidth);

        const layout = grid.layout_manager;
        const size = layout._getChildrenMaxSize();
        const [left, top, columnSpacing, rowSpacing] = layout._calculateSpacing(size);
        const {columnsPerPage, rowsPerPage, pageWidth} = layout;
        if (size <= 0 || pageWidth <= 0)
            return;

        // 格线沿图标行列定位，翻页时跟随网格滚动。
        const rows = cellEdges(projectY(gridY) + top * scaleY, size * scaleY,
            rowSpacing * scaleY, rowsPerPage);
        const rtl = grid.get_text_direction() === Clutter.TextDirection.RTL;
        const node = area.get_theme_node();
        const line = appearance.color ?? node.get_foreground_color();
        const overhangX = Math.round(appearance.overhang * scaleX);
        const overhangY = Math.round(appearance.overhang * scaleY);
        const hover = node.get_color('-cell-hover-color');
        const pressed = node.get_color('-cell-pressed-color');
        cr.rectangle(clipLeft, projectY(viewportY), clipRight - clipLeft,
            viewportHeight * height / stageHeight);
        cr.clip();

        for (let page = 0; page < grid.nPages; page++) {
            const pageOffset = (rtl ? grid.nPages - 1 - page : page) * pageWidth;
            const columns = cellEdges(projectX(gridX) + (pageOffset + left) * scaleX,
                size * scaleX, columnSpacing * scaleX, columnsPerPage);
            if (columns.at(-1) + overhangX < clipLeft || columns[0] - overhangX > clipRight)
                continue;

            if (highlights) {
                for (const tile of grid.getItemsAtPage(page)) {
                    const value = highlights.get(tile)?.value ?? 0;
                    if (tile.visible && value > 0)
                        paintHighlight(cr, tile, value, columns, rows, projectX, projectY, hover, pressed);
                }
            }
            paintLines(cr, columns, rows, line, overhangX, overhangY);
        }
    } finally {
        cr.$dispose();
    }
}

function cellEdges(start, size, spacing, count) {
    const pitch = size + spacing;
    // 四周各留半个图标间距，使外侧格子与中间格子等宽、等高。
    const firstEdge = start - spacing / 2;
    const edges = [];
    for (let edge = 0; edge <= count; edge++)
        edges.push(Math.round(firstEdge + edge * pitch));
    return edges;
}

function paintHighlight(cr, tile, value, columns, rows, projectX, projectY, hover, pressed) {
    const [x, y] = tile.get_transformed_position();
    const [width, height] = tile.get_transformed_size();
    const column = columns.findIndex(edge => edge > projectX(x + width / 2));
    const row = rows.findIndex(edge => edge > projectY(y + height / 2));
    if (column <= 0 || row <= 0)
        return;

    const opacity = value <= 1 ? hover.alpha * value : hover.alpha + (pressed.alpha - hover.alpha) * (value - 1);
    cr.setSourceRGBA(hover.red / 255, hover.green / 255, hover.blue / 255, opacity / 255);
    const left = columns[column - 1];
    const top = rows[row - 1];
    cr.rectangle(left, top, columns[column] - left, rows[row] - top);
    cr.fill();
}

function paintLines(cr, columns, rows, color, overhangX, overhangY) {
    cr.setSourceColor(color);
    cr.setLineWidth(1);
    for (const x of columns) {
        cr.moveTo(x + 0.5, rows[0] - overhangY);
        cr.lineTo(x + 0.5, rows.at(-1) + 1 + overhangY);
    }
    for (const y of rows) {
        cr.moveTo(columns[0] - overhangX, y + 0.5);
        cr.lineTo(columns.at(-1) + 1 + overhangX, y + 0.5);
    }
    cr.stroke();
}
