#!/usr/bin/python

import os
from datetime import datetime
import time as time_module
import subprocess
import glob
import curses

os.system("")

WHITE = "\033[38;5;231m"
ORANGE = "\033[38;5;208m"
GREEN = "\033[38;5;120m"
RED = "\033[38;5;196m"
YELLOW = "\033[38;5;226m"
CYAN = "\033[38;5;159m"
BLUE = "\033[38;5;27m"
PURPLE = "\033[38;5;93m"
RESET = "\033[0m"

# >>> الحل المضمون: نستخدم المسار المباشر الذي وجدناه <<<
EDITOR = "/usr/bin/micro" if os.path.exists("/usr/bin/micro") else "nano"

# الزوايا الناعمة
rounded = {
    'tl': '╭', 'tr': '', 'bl': '╰', 'br': '╯'
}

# الخطوط
lines = {
    'h': '─', 'v': '│', 'h_double': '═', 'v_double': '║'
}

# الزوايا الحادة
sharp = {
    'tl': '┌', 'tr': '', 'bl': '└', 'br': '',
    't': '┬', 'b': '', 'l': '├', 'r': '┤', 'c': '┼'
}

firstWork_line = 0
secondWork_line = 1
thirdWork_line = 2
forthWork_line = 3
fifthWork_line = 4

firstWork_priority_line = 5
secondWork_priority_line = 6
thirdWork_priority_line = 7
forthWork_priority_line = 8
fifthWork_priority_line = 9

with open('saves/files.txt', 'r') as file:
    file_lines = file.readlines()

while len(file_lines) < 10:
    file_lines.append("\n")

firstWork_line = file_lines[0].strip()
secondWork_line = file_lines[1].strip()
thirdWork_line = file_lines[2].strip()
forthWork_line = file_lines[3].strip()
fifthWork_line = file_lines[4].strip()
firstWork_priority_line = file_lines[5].strip()
secondWork_priority_line = file_lines[6].strip()
thirdWork_priority_line = file_lines[7].strip()
forthWork_priority_line = file_lines[8].strip()
fifthWork_priority_line = file_lines[9].strip()

todo = [firstWork_line, secondWork_line, thirdWork_line, forthWork_line, fifthWork_line]
priority = [firstWork_priority_line, secondWork_priority_line, thirdWork_priority_line, forthWork_priority_line, fifthWork_priority_line]

task_timers = []
try:
    with open('saves/time and settings.txt', 'r') as t_file:
        t_lines = t_file.readlines()
    
    while len(t_lines) < 10:
        t_lines.append("\n")
        
    for i in range(5):
        dur = t_lines[i].strip()
        start_str = t_lines[i+5].strip()
        
        start_time = None
        if start_str != "None" and start_str != "":
            try:
                start_time = datetime.fromisoformat(start_str)
            except:
                start_time = None
                
        task_timers.append({
            "start": start_time,
            "started": (dur == "DURING..."),
            "duration": dur
        })
except FileNotFoundError:
    task_timers = [{"start": None, "started": False, "duration": ""} for _ in range(5)]

def get_start_time(time_str):
    if time_str == "None" or time_str == "":
        return None
    try:
        return datetime.fromisoformat(time_str)
    except:
        return None

task_count = sum(1 for task in todo if task != "")
task_done_count = 0
dayly_task_count = 0

doprograme = True

def save_time_settings():
    with open('saves/time and settings.txt', 'w') as t_file:
        for i in range(5):
            t_file.write(task_timers[i]["duration"] + "\n")
        for i in range(5):
            if task_timers[i]["start"]:
                t_file.write(task_timers[i]["start"].isoformat() + "\n")
            else:
                t_file.write("None\n")


def _journal_ui_logic(stdscr):
    curses.curs_set(0)
    stdscr.keypad(True)
    
    curses.start_color()
    curses.init_pair(1, curses.COLOR_CYAN, curses.COLOR_BLACK)
    curses.init_pair(2, curses.COLOR_WHITE, curses.COLOR_BLACK)
    curses.init_pair(3, curses.COLOR_YELLOW, curses.COLOR_BLACK)
    curses.init_pair(4, curses.COLOR_GREEN, curses.COLOR_BLACK)

    notes_dir = "notes/"
    if not os.path.exists(notes_dir):
        os.makedirs(notes_dir)

    current_row = 0
    while True:
        stdscr.clear()
        h, w = stdscr.getmaxyx()
        
        notes_files = sorted(glob.glob(f"{notes_dir}*.txt"))
        notes_names = [os.path.basename(f).replace('.txt', '') for f in notes_files]
        
        if not notes_names:
            notes_names = ["(No notes yet. Press 'n' to create)"]

        title = f" JOURNAL (Editor: micro) - (↑↓:Nav | Enter:Edit | n:New | q:Quit) "
        stdscr.attron(curses.color_pair(3) | curses.A_BOLD)
        stdscr.addstr(0, 0, title.center(w-1)[:w-1])
        stdscr.attroff(curses.color_pair(3) | curses.A_BOLD)
        stdscr.addstr(1, 0, "─" * (w-1))

        for idx, name in enumerate(notes_names):
            y = 2 + idx
            if y < h - 1:
                if idx == current_row:
                    stdscr.attron(curses.color_pair(1) | curses.A_REVERSE)
                    stdscr.addstr(y, 2, f" > {name} ".ljust(w-3)[:w-3])
                    stdscr.attroff(curses.color_pair(1) | curses.A_REVERSE)
                else:
                    stdscr.attron(curses.color_pair(2))
                    stdscr.addstr(y, 2, f"   {name}")
                    stdscr.attroff(curses.color_pair(2))

        stdscr.refresh()
        key = stdscr.getch()

        if key == curses.KEY_UP and current_row > 0:
            current_row -= 1
        elif key == curses.KEY_DOWN and current_row < len(notes_names) - 1:
            current_row += 1
        elif key == ord('q') or key == ord('Q'):
            break
        elif key == ord('n') or key == ord('N'):
            stdscr.clear()
            stdscr.refresh()
            curses.endwin()
            
            new_name = input("Enter note name: ").strip().replace(" ", "_")
            if new_name:
                filename = f"{notes_dir}{new_name}.txt"
                if not os.path.exists(filename):
                    open(filename, 'w').close()
                subprocess.call([EDITOR, filename])
        elif key == 10 or key == curses.KEY_ENTER:
            if notes_files and current_row < len(notes_files):
                curses.endwin()
                subprocess.call([EDITOR, notes_files[current_row]])

def start_journal_mode():
    curses.wrapper(_journal_ui_logic)


if __name__ == "__main__":
    doprograme = True

    while doprograme == True:
        print(f"{BLUE}to add a task, type:{RESET}            {GREEN}add TaskName{RESET}")
        print(f"{BLUE}to show your tasks, type:{RESET}       {GREEN}show{RESET}")
        print(f"{BLUE}to mark a task as done, type:{RESET}   {GREEN}done TaskName{RESET}")

        print("")
        print(f"{GREEN}Your to-do list: {RESET}")
        ToDoList = 0
        print(f"{PURPLE}┌─tasks────────────────┬─priority──┬─Time──────╮{sharp['tr']}{RESET}")
        print(f"{PURPLE}│                      │           │           │{RESET}")
        
        while ToDoList < 5:
            duration_text = task_timers[ToDoList]["duration"]
            if not duration_text:
                duration_text = "--"

            freeSpace = 18 - len(todo[ToDoList])
            
            if todo[ToDoList] == "":
                priority[ToDoList] = ""
                duration_text = "--"

            if priority[ToDoList] == "H":
                priorityColor = f"{RED}     H     {RESET}"
                taskColor = f"{RED}{todo[ToDoList]}{RESET}"
            elif priority[ToDoList] == "M":
                priorityColor = f"{YELLOW}     M     {RESET}"
                taskColor = f"{YELLOW}{todo[ToDoList]}{RESET}"
            elif priority[ToDoList] == "L":
                priorityColor = f"{GREEN}     L     {RESET}"
                taskColor = f"{GREEN}{todo[ToDoList]}{RESET}"
            else:
                priorityColor = f"{WHITE} {priority[ToDoList]}{RESET}"
                taskColor = f"{WHITE}{todo[ToDoList]}{RESET}"
                
            taskNumber = ToDoList + 1
            
            if todo[ToDoList] != "" and priority[ToDoList] in ["L","M","H"]:
                print(f"{PURPLE}│ {taskNumber}- {RESET}" + taskColor + " " * freeSpace + f"{PURPLE}│{RESET}" + priorityColor + f"{PURPLE}│{RESET}" + f" {duration_text:<9} " + f"{PURPLE}│{RESET}")
            elif priority[ToDoList] not in ["L","M","H"] and todo[ToDoList] != "":
                print(f"{PURPLE}│ {taskNumber}- {RESET}" + taskColor + " " * freeSpace + f"{PURPLE}│{RESET}" + " "* 11 + f"{PURPLE}│{RESET}" + f" {duration_text:<9} " + f"{PURPLE}│{RESET}")
            elif todo[ToDoList] == "" and priority[ToDoList] not in ["L","M","H"]:
                print(f"{PURPLE}│ {taskNumber}- {RESET}" + todo[ToDoList] + " " * 18 + f"{PURPLE}│{RESET}" + " "* 11 + f"{PURPLE}│{RESET}" + f" {duration_text:<9} " + f"{PURPLE}│{RESET}")
            
            ToDoList += 1
            
        print(f"{PURPLE}│                      │           │           │{RESET}")
        print(f"{PURPLE}{sharp['bl']}──────────────────────┴───────────┴───────────╯{sharp['br']}{RESET}")
        print(f"{GREEN}You have {task_count} tasks in your to-do list.{RESET}")

        print("\n")
        print(f"{PURPLE}╭───────────────────────────────{RESET}")
        command = str(input(f"{PURPLE}╰─ {RESET}"))

        if command.startswith("journal") or command == "notes":
            start_journal_mode()
            os.system('clear')
            continue

        taskAlphabetLimit = 20

        if command[0:3] == "add":
            freeSlot = False
            task = command[4:].strip()
            for i in range(5):
                if len(task) <= taskAlphabetLimit:
                    if todo[i] == "":
                        todo[i] = task
                        freeSlot = True
                        task_timers[i]["start"] = datetime.now()
                        task_timers[i]["started"] = True
                        task_timers[i]["duration"] = "DURING..."
                        break
                else:
                    os.system('clear')
                    print(f"{RED}Task name is too long. Please enter a shorter task name.{RESET}")
                    break

            with open('saves/files.txt', 'w') as file:
                file.write(todo[0] + "\n")
                file.write(todo[1] + "\n")
                file.write(todo[2] + "\n")
                file.write(todo[3] + "\n")
                file.write(todo[4] + "\n")
                file.write(priority[0] + "\n")
                file.write(priority[1] + "\n")
                file.write(priority[2] + "\n")
                file.write(priority[3] + "\n")
                file.write(priority[4] + "\n")
                save_time_settings()

        elif command[0:4] == "done":
            task = command[5:].strip()
            task_number = int(command[5:].strip()) - 1

            if 0 <= task_number < 5 and todo[task_number] != "":
                if task_timers[task_number]["start"]:
                    end_time = datetime.now()
                    start_time = task_timers[task_number]["start"]
                    duration = end_time - start_time
                
                    total_seconds = int(duration.total_seconds())
                    hours = total_seconds // 3600
                    minutes = (total_seconds % 3600) // 60
                    seconds = total_seconds % 60
                
                    if hours > 0:
                        task_timers[task_number]["duration"] = f"{hours}h {minutes}m {seconds}s"
                    elif minutes > 0:
                        task_timers[task_number]["duration"] = f"{minutes}m {seconds}s"
                    else:
                        task_timers[task_number]["duration"] = f"{seconds}s"
            
                todo[task_number] = ""
                task_timers[task_number]["started"] = False
                print(f"✓ Task done! Duration: {task_timers[task_number]['duration']}")

            with open('saves/files.txt', 'w') as file:
                file.write(todo[0] + "\n")
                file.write(todo[1] + "\n")
                file.write(todo[2] + "\n")
                file.write(todo[3] + "\n")
                file.write(todo[4] + "\n")
                file.write(priority[0] + "\n")
                file.write(priority[1] + "\n")
                file.write(priority[2] + "\n")
                file.write(priority[3] + "\n")
                file.write(priority[4] + "\n")
                save_time_settings()

        elif command[0:8] == "priority":
            task = command[9:10].strip()
            taskPriority = command[11:12].strip()
            foundTask = False
            for i in range(5):
                if taskPriority in ["L", "M", "H"]:
                    if task == "1":
                        priority[0] = taskPriority
                    elif task == "2":
                        priority[1] = taskPriority
                    elif task == "3":
                        priority[2] = taskPriority
                    elif task == "4":
                        priority[3] = taskPriority
                    elif task == "5":
                        priority[4] = taskPriority
                    else:
                        os.system('clear')
                        print(f"{RED}Invalid task number. Please enter a number between 1 and 5.{RESET}")
                        break       
                    foundTask = True

            with open('saves/files.txt', 'w') as file:
                file.write(todo[0] + "\n")
                file.write(todo[1] + "\n")
                file.write(todo[2] + "\n")
                file.write(todo[3] + "\n")
                file.write(todo[4] + "\n")
                file.write(priority[0] + "\n")
                file.write(priority[1] + "\n")
                file.write(priority[2] + "\n")
                file.write(priority[3] + "\n")
                file.write(priority[4] + "\n")
                save_time_settings()
                
        elif command[0:5] == "clear":
            os.system('clear')
        
        elif command[0:4] == "exit":
            os.system('clear')
            print(f"{GREEN}Thank you for using the program!{RESET}")
            print(f"{GREEN}Your to-do list has been saved.{RESET}")
            print("\n")
            print("Exiting the program.")
            doprograme = False  
        else:
            os.system('clear')
            print(f"{RED}Invalid "+ command +". Please try again.{RESET}")