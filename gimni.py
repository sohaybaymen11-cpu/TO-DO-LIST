#!/usr/bin/python

# قراءة المهام من الملف (إن وجدت) أو إنشاء قائمة فارغة
todo = ["", "", "", "", ""]

# قراءة ما كتبه المستخدم
command = str(input("Enter command (e.g., add TaskName): "))

# فحص ما إذا كان الأمر يبدأ بـ add
if command.startswith("add"):
    # استخراج المهمة المكتوبة بعد كلمة add (من الحرف رقم 4 إلى النهاية)
    new_task = command[4:].strip()
    
    # البحث عن أول خانة فارغة في القائمة
    found_empty_slot = False
    for i in range(5):
        if todo[i] == "":  # وجدنا خانة فارغة!
            todo[i] = new_task + "\n"
            found_empty_slot = True
            print(f"Added successfully to slot {i}!")
            break  # اخرج من الحلقة لأننا أتممنا المهمة
            
    if not found_empty_slot:
        print("Your to-do list is full!")

    print("Your to-do list:")
    for task in todo:
        print(task, end="")

elif command.startswith("show"):
    print("Your to-do list:")
    for task in todo:
        print(task, end="")