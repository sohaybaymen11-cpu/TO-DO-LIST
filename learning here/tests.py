#!/usr/bin/env python3
import curses
import os
import sys

class SimpleEditor:
    def __init__(self, stdscr, filename):
        self.stdscr = stdscr
        self.filename = filename
        self.lines = []
        self.cursor_y = 0
        self.cursor_x = 0
        self.scroll_y = 0
        self.modified = False
        
        # تحميل الملف
        self.load_file()
        
        # إعداد الألوان
        curses.start_color()
        curses.use_default_colors()
        curses.init_pair(1, curses.COLOR_CYAN, -1)      # للعنوان
        curses.init_pair(2, curses.COLOR_YELLOW, -1)    # للسطر المحدد
        curses.init_pair(3, curses.COLOR_GREEN, -1)     # للرسائل
        curses.init_pair(4, curses.COLOR_RED, -1)       # للأخطاء
        
        # إعدادات
        curses.curs_set(1)  # إظهار المؤشر
        self.stdscr.keypad(True)
        
        # تشغيل المحرر
        self.run()
    
    def load_file(self):
        """تحميل محتوى الملف"""
        if os.path.exists(self.filename):
            with open(self.filename, 'r', encoding='utf-8') as f:
                self.lines = f.read().splitlines()
        else:
            self.lines = [""]  # ملف جديد
    
    def save_file(self):
        """حفظ الملف"""
        try:
            with open(self.filename, 'w', encoding='utf-8') as f:
                f.write('\n'.join(self.lines))
            self.modified = False
            self.show_message(f"✓ Saved: {self.filename}", 2)
        except Exception as e:
            self.show_message(f"✗ Error: {str(e)}", 4)
    
    def show_message(self, msg, color_pair=3):
        """عرض رسالة في الأسفل"""
        h, w = self.stdscr.getmaxyx()
        self.stdscr.addstr(h-1, 0, msg.ljust(w-1)[:w-1], curses.color_pair(color_pair) | curses.A_BOLD)
        self.stdscr.refresh()
        curses.napms(1500)  # انتظر 1.5 ثانية
    
    def draw(self):
        """رسم الواجهة"""
        self.stdscr.clear()
        h, w = self.stdscr.getmaxyx()
        
        # رسم شريط العنوان
        title = f" My Editor - {os.path.basename(self.filename)} "
        if self.modified:
            title += "[*]"
        self.stdscr.attron(curses.color_pair(1) | curses.A_BOLD)
        self.stdscr.addstr(0, 0, title.center(w-1)[:w-1])
        self.stdscr.attroff(curses.color_pair(1) | curses.A_BOLD)
        
        # خط فاصل
        self.stdscr.addstr(1, 0, "─" * (w-1))
        
        # رسم المحتوى
        content_h = h - 3  # نترك سطراً للعنوان وسطراً للرسالة
        visible_lines = self.lines[self.scroll_y:self.scroll_y + content_h]
        
        for i, line in enumerate(visible_lines):
            y = 2 + i
            if y >= h - 1:
                break
            
            # تلوين السطر المحدد
            if i + self.scroll_y == self.cursor_y:
                self.stdscr.attron(curses.color_pair(2))
                self.stdscr.addstr(y, 0, line.ljust(w-1)[:w-1])
                self.stdscr.attroff(curses.color_pair(2))
            else:
                self.stdscr.addstr(y, 0, line.ljust(w-1)[:w-1])
        
        # رسم شريط الحالة في الأسفل
        status = f" Line:{self.cursor_y+1} Col:{self.cursor_x+1} | Ctrl+S:Save | Ctrl+Q:Quit "
        self.stdscr.addstr(h-1, 0, status.ljust(w-1)[:w-1], curses.A_REVERSE)
        
        # تحريك المؤشر للموقع الصحيح
        try:
            screen_y = 2 + (self.cursor_y - self.scroll_y)
            if 2 <= screen_y < h - 1:
                self.stdscr.move(screen_y, min(self.cursor_x, w-2))
        except:
            pass
        
        self.stdscr.refresh()
    
    def handle_input(self, key):
        """معالجة المدخلات"""
        h, w = self.stdscr.getmaxyx()
        content_h = h - 3
        
        # Ctrl+S (الحفظ) - في curses هو 19
        if key == 19:
            self.save_file()
            return True
        
        # Ctrl+Q (الخروج) - في curses هو 17
        if key == 17:
            if self.modified:
                self.show_message("Unsaved changes! Ctrl+Q again to force quit", 4)
                # إذا ضغط Ctrl+Q مرة أخرى خلال 1.5 ثانية، سيخرج
            return False
        
        # الأسهم
        if key == curses.KEY_UP and self.cursor_y > 0:
            self.cursor_y -= 1
            if self.cursor_y < self.scroll_y:
                self.scroll_y = self.cursor_y
        elif key == curses.KEY_DOWN and self.cursor_y < len(self.lines) - 1:
            self.cursor_y += 1
            if self.cursor_y >= self.scroll_y + content_h:
                self.scroll_y = self.cursor_y - content_h + 1
        elif key == curses.KEY_LEFT and self.cursor_x > 0:
            self.cursor_x -= 1
        elif key == curses.KEY_RIGHT:
            current_line = self.lines[self.cursor_y] if self.cursor_y < len(self.lines) else ""
            if self.cursor_x < len(current_line):
                self.cursor_x += 1
        
        # Home / End
        elif key == curses.KEY_HOME:
            self.cursor_x = 0
        elif key == curses.KEY_END:
            current_line = self.lines[self.cursor_y] if self.cursor_y < len(self.lines) else ""
            self.cursor_x = len(current_line)
        
        # Backspace
        elif key == curses.KEY_BACKSPACE or key == 127 or key == 8:
            if self.cursor_x > 0:
                line = self.lines[self.cursor_y]
                self.lines[self.cursor_y] = line[:self.cursor_x-1] + line[self.cursor_x:]
                self.cursor_x -= 1
                self.modified = True
            elif self.cursor_y > 0:
                # دمج السطر مع السابق
                prev_line = self.lines[self.cursor_y - 1]
                curr_line = self.lines[self.cursor_y]
                self.cursor_x = len(prev_line)
                self.lines[self.cursor_y - 1] = prev_line + curr_line
                del self.lines[self.cursor_y]
                self.cursor_y -= 1
                self.modified = True
        
        # Delete
        elif key == curses.KEY_DC:
            line = self.lines[self.cursor_y]
            if self.cursor_x < len(line):
                self.lines[self.cursor_y] = line[:self.cursor_x] + line[self.cursor_x+1:]
                self.modified = True
        
        # Enter (سطر جديد)
        elif key == 10 or key == curses.KEY_ENTER:
            line = self.lines[self.cursor_y]
            self.lines[self.cursor_y] = line[:self.cursor_x]
            self.lines.insert(self.cursor_y + 1, line[self.cursor_x:])
            self.cursor_y += 1
            self.cursor_x = 0
            self.modified = True
        
        # الأحرف العادية (قابل للطباعة)
        elif 32 <= key <= 126:  # ASCII قابل للطباعة
            line = self.lines[self.cursor_y]
            self.lines[self.cursor_y] = line[:self.cursor_x] + chr(key) + line[self.cursor_x:]
            self.cursor_x += 1
            self.modified = True
        
        return True
    
    def run(self):
        """الحلقة الرئيسية"""
        running = True
        while running:
            self.draw()
            key = self.stdscr.getch()
            running = self.handle_input(key)


def open_my_editor(filename):
    """دالة لفتح المحرر"""
    def wrapper(stdscr):
        SimpleEditor(stdscr, filename)
    
    curses.wrapper(wrapper)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python my_editor.py <filename>")
        sys.exit(1)
    
    open_my_editor(sys.argv[1])