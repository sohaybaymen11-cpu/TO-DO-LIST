#!/usr/bin/python

#المهمة الاولى بالسطر الاول من files.txt
#المهمة الثانية بالسطر الثاني من files.txt
#المهمة الثالثة بالسطر الثالث من files.txt
#المهمة الرابعة بالسطر الرابع من files.txt
#المهمة الخامسة بالسطر الخامس من files.txt

from datetime import datetime, time
import os
import time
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


# الزوايا الناعمة
rounded = {
    'tl': '╭',  # top-left
    'tr': '',  # top-right
    'bl': '╰',  # bottom-left
    'br': '╯',  # bottom-right
}

# الخطوط
lines = {
    'h': '─',   # horizontal
    'v': '│',   # vertical
    'h_double': '═',
    'v_double': '║',
}

# الزوايا الحادة
sharp = {
    'tl': '┌',
    'tr': '┐',
    'bl': '└',
    'br': '┘',
}

middle = {
    't': '┬',  # top
    'b': '┴',  # bottom
    'l': '├',  # left
    'r': '┤',  # right
    'c': '┼',  # center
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
#ترتيب و تخزين المعلومات في files.txt
with open('files.txt', 'r') as file:
    lines = file.readlines()

firstWork_line = lines[0].strip()
secondWork_line = lines[1].strip()
thirdWork_line = lines[2].strip()
forthWork_line = lines[3].strip()
fifthWork_line = lines[4].strip()
firstWork_priority_line = lines[5].strip()
secondWork_priority_line = lines[6].strip()
thirdWork_priority_line = lines[7].strip()
forthWork_priority_line = lines[8].strip()
fifthWork_priority_line = lines[9].strip()

TTFL = lines[10].strip
TTSL = lines[11].strip
TTTL = lines[12].strip
TTFL = lines[13].strip
TTFIL = lines[14].strip


todo = [firstWork_line, secondWork_line, thirdWork_line, forthWork_line, fifthWork_line]
priority = [firstWork_priority_line, secondWork_priority_line, thirdWork_priority_line, forthWork_priority_line, fifthWork_priority_line]

# حساب عدد المهام - task count
task_count = 0
task_done_count = 0
dayly_task_count = 0

taskTimer = [TTFL , TTSL , TTTL , TTFL , TTFIL]

for task in todo:
    if task != "":
        task_count += 1

doprograme = True

while doprograme == True:

    # ============================================================
    #طباعة التعليمات و قائمة المهام

    print(f"{BLUE}to add a task, type:{RESET}            {GREEN}add TaskName{RESET}")
    print(f"{BLUE}to show your tasks, type:{RESET}       {GREEN}show{RESET}")
    print(f"{BLUE}to mark a task as done, type:{RESET}   {GREEN}done TaskName{RESET}")

    print("")
    print(f"{GREEN}Your to-do list: {RESET}")
    ToDoList = 0
    print(f"{PURPLE}╭─tasks────────────────┬─priority──╮{RESET}")
    print(f"{PURPLE}│                      │           │{RESET}")
    #قائمة المهمات
    while ToDoList < 5:to add a task, type:            add TaskName
to show your tasks, type:       show
        #تحديد الفراغات
        freeSpace = 18 - len(todo[ToDoList])
        
        if todo[ToDoList] == "":
            priority[ToDoList] = ""

        #تحديد الالوان حسب الاولوية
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
        #priority , todo true
        if todo[ToDoList] != "" and priority[ToDoList] in ["L","M","H"]:
            print(f"{PURPLE}│ {taskNumber}- {RESET}" + taskColor + " " * freeSpace + f"{PURPLE}│{RESET}" + priorityColor + f"{PURPLE}│{RESET}")
        #todo true priority null
        elif priority[ToDoList] not in ["L","M","H"] and todo[ToDoList] != "":
            print(f"{PURPLE}│ {taskNumber}- {RESET}" + taskColor + " " * freeSpace + f"{PURPLE}│{RESET}" + " "* 11 + f"{PURPLE}│{RESET}")
        #priority null todo null
        elif todo[ToDoList] == "" and priority[ToDoList] not in ["L","M","H"]:
            print(f"{PURPLE}│ {taskNumber}- {RESET}" + todo[ToDoList] + " " * 18 + f"{PURPLE}│{RESET}" + " "* 11 + f"{PURPLE}│{RESET}")
        
        ToDoList += 1
    print(f"{PURPLE}│                      │           │{RESET}")
    print(f"{PURPLE}╰──────────────────────┴───────────╯{RESET}")
    print(taskTimer)
    #اظهار عدد المهام

    print(f"{GREEN}You have {task_count} tasks in your to-do list.{RESET}")

    # =============================================================
    #input
    print("\n")
    print(f"{PURPLE}╭───────────────────────────────{RESET}")
    command = str(input(f"{PURPLE}╰─ {RESET}"))

    taskAlphabetLimit = 20

    if command[0:3] == "add":
        
        freeSlot = False
        task = command[4:].strip()
        for i in range(5):
            if len(task) <= taskAlphabetLimit:
                if todo[i] == "":
                    todo[i] = task
                    taskTimer[i] = time.time()
                    freeSlot = True
                    break
            else:
                os.system('clear')
                print(f"{RED}Task name is too long. Please enter a shorter task name.{RESET}")
                break

        with open('files.txt', 'w') as file:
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
            file.write(taskTimer[0] + "\n")
            file.write(taskTimer[1] + "\n")
            file.write(taskTimer[2] + "\n")
            file.write(taskTimer[3] + "\n")
            file.write(taskTimer[4] + "\n")

    #انهاء المهمة 
    elif command[0:4] == "done":

        task = command[5:].strip()
        foundTask = False

        if task == "1":
            todo[0] = ""
            task_done_count += 1
            task_count -= 1
            taskTimer[0] = time.time()
            os.system('clear')
            print("task done")
        elif task == "2":
            todo[1] = ""
            task_done_count += 1
            task_count -= 1
            taskTimer[1] = time.time()
            os.system('clear')
            print("task done")
        elif task == "3":
            todo[2] = ""
            task_done_count += 1
            task_count -= 1
            taskTimer[2] = time.time()
            os.system('clear')
            print("task done")
        elif task == "4":
            todo[3] = ""
            task_done_count += 1
            task_count -= 1
            taskTimer[3] = time.time()
            os.system('clear')
            print("task done")
        elif task == "5":
            todo[4] = ""
            task_done_count += 1
            task_count -= 1
            taskTimer[4] = time.time()
            os.system('clear')
            print("task done")

        with open('files.txt', 'w') as file:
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
            file.write(taskTimer[0] + "\n")
            file.write(taskTimer[1] + "\n")
            file.write(taskTimer[2] + "\n")
            file.write(taskTimer[3] + "\n")
            file.write(taskTimer[4] + "\n")
        

    elif command[0:8] == "priority" :
        task = command[9:10].strip()
        taskPriority = command[11:12].strip()
        foundTask = False
        for i in range(5):

            if  taskPriority in ["L", "M", "H"]:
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

        with open('files.txt', 'w') as file:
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