import tkinter as tk
from tkinter import ttk

def create_bordered_frame(parent, title="user"):
    """
    إنشاء Frame مع border مثل الصورة
    """
    # Frame خارجي للـ border
    outer_frame = tk.Frame(parent, bg="#c9783f", bd=2)
    outer_frame.pack(fill="x", padx=10, pady=10)
    
    # Label للعنوان
    title_label = tk.Label(
        outer_frame, 
        text=title, 
        bg="#c9783f", 
        fg="white",
        font=("Arial", 10, "bold")
    )
    title_label.place(x=10, y=-10)
    
    # Frame داخلي للمحتوى
    inner_frame = tk.Frame(outer_frame, bg="#1e1e2e")
    inner_frame.pack(fill="both", expand=True, padx=2, pady=2)
    
    return inner_frame

# مثال كامل
root = tk.Tk()
root.title("To-Do List")
root.configure(bg="#2d2d3d")

# إنشاء الـ bordered frame
content_frame = create_bordered_frame(root, "user")

# إضافة نص
text_widget = tk.Text(
    content_frame, 
    bg="#1e1e2e", 
    fg="#e0e0e0",
    font=("Courier", 12),
    wrap="word",
    borderwidth=0,
    highlightthickness=0
)
text_widget.pack(fill="both", expand=True, padx=10, pady=10)
text_widget.insert("1.0", "I want you to discover this codebase.\nTo do that, spawn 2 sub-agents.")
text_widget.config(state="disabled")  # للقراءة فقط

root.mainloop()