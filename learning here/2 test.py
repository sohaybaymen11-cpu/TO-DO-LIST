import curses      # للتحكم في شاشة التيرمنال
import glob        # للبحث عن ملفات (مثل *.txt)
import subprocess  # لتشغيل برامج خارجية (مثل nano)
import os          # للتعامل مع الملفات والمجلدات

def main(stdscr):
    stdscr.clear()
    stdscr.addstr(5, 10, "مرحباً")
    stdscr.refresh()

if __name__ == "__main__":
    curses.wrapper(main)