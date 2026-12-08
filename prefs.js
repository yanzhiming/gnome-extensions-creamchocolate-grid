// SPDX-License-Identifier: GPL-3.0-or-later

import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class CreamChocolatePreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({
            title: '应用抽屉和文件夹',
        });
        const [, range] = settings.settings_schema.get_key('line-overhang').get_range().deepUnpack();
        const [lower, upper] = range.deepUnpack();
        const length = new Adw.SpinRow({
            title: '格线延伸长度',
            subtitle: '格线伸出网格边框的距离（像素）',
            adjustment: new Gtk.Adjustment({lower, upper, step_increment: 1, page_increment: 4}),
        });
        settings.bind('line-overhang', length, 'value', Gio.SettingsBindFlags.DEFAULT);
        const resetLength = resetButton('恢复默认长度');
        resetLength.connect('clicked', () => settings.reset('line-overhang'));
        length.add_suffix(resetLength);
        group.add(length);

        const color = new Adw.ActionRow({title: '格线颜色'});
        const choose = new Gtk.Button({
            label: '选择颜色…',
            valign: Gtk.Align.CENTER,
        });
        const resetColor = resetButton('恢复主题颜色');
        const updateColor = () => {
            const current = settings.get_string('line-color');
            color.subtitle = current || '跟随主题';
            resetColor.sensitive = current !== '';
        };
        updateColor();
        const colorChangedId = settings.connect('changed::line-color', updateColor);
        window.connect('close-request', () => {
            settings.disconnect(colorChangedId);
            return false;
        });

        const dialog = new Gtk.ColorDialog({title: '格线颜色', with_alpha: true});
        choose.connect('clicked', () => {
            const current = new Gdk.RGBA();
            const initial = current.parse(settings.get_string('line-color')) ? current : null;
            dialog.choose_rgba(window, initial, null, (_dialog, result) => {
                try {
                    const selected = dialog.choose_rgba_finish(result);
                    settings.set_string('line-color', selected.to_string());
                } catch (error) {
                    if (!error.matches(Gtk.DialogError, Gtk.DialogError.DISMISSED) &&
                        !error.matches(Gtk.DialogError, Gtk.DialogError.CANCELLED))
                        console.error(error);
                }
            });
        });
        resetColor.connect('clicked', () => settings.reset('line-color'));
        color.add_suffix(choose);
        color.add_suffix(resetColor);
        color.activatable_widget = choose;
        group.add(color);
        page.add(group);
        window.add(page);
    }
}

function resetButton(tooltip) {
    return new Gtk.Button({
        icon_name: 'edit-undo-symbolic',
        tooltip_text: tooltip,
        valign: Gtk.Align.CENTER,
        css_classes: ['flat'],
    });
}
