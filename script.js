const scriptURL = 'https://script.google.com/macros/s/AKfycbyffQqTMKbHDRDnGnw9TBr4qgMrozLZkFtO8QZ_mYpx6xahT66zBwD-1hJnk-rI0U7Xew/exec';

// استرجاع المعلمات من الذاكرة المحلية
let teachers = JSON.parse(localStorage.getItem('savedTeachers')) || []; 
const teacherSelect = document.getElementById("teacher");
let bookings = [];

// 1. جلب البيانات من قوقل شيت وتحديث الواجهة
async function fetchDataFromSheets() {
    try {
        const response = await fetch(scriptURL);
        const data = await response.json();
        if (data) {
            bookings = data; 
            updateSchedule(); 
            renderBookings(); 
        }
    } catch (error) {
        console.error("خطأ في جلب البيانات:", error);
    }
}

// تحديث تلقائي كل 30 ثانية لضمان المزامنة للجميع
setInterval(fetchDataFromSheets, 30000);

// 2. تلوين الحصص في الواجهة الرئيسية (أحمر للمحجوز)
function updateSchedule() {
    const box = document.getElementById("dailySchedule");
    if (!box) return;
    box.innerHTML = "";

    const now = new Date();
    const todayStr = now.toLocaleDateString('en-CA'); 

    for (let i = 1; i <= 8; i++) {
        const div = document.createElement("div");
        
        // البحث عن حجز مطابق لليوم ورقم الحصة
        const booked = bookings.find(b => {
            if (!b.date) return false;
            const bDateStr = new Date(b.date).toLocaleDateString('en-CA');
            return String(b.period) === String(i) && bDateStr === todayStr;
        });

        if (booked) {
            div.className = "booked";
            div.style.backgroundColor = "#B0303B"; 
            div.style.color = "#FFFFFF";
            div.textContent = `الحصة ${i} 🔴 محجوز`;
        } else {
            div.className = "available";
            div.style.backgroundColor = "#FDECEC"; 
            div.style.color = "#63161B";
            div.textContent = `الحصة ${i} 🟢 متاح`;
        }
        box.appendChild(div);
    }
}

// 3. إرسال الحجز لقوقل شيت (تم إصلاح طريقة الإرسال)
document.getElementById("bookingForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const submitBtn = e.target.querySelector('button');
    submitBtn.innerText = "جاري الحفظ والمزامنة...";
    submitBtn.disabled = true;

    const newBooking = {
        date: document.getElementById("date").value,
        teacher: document.getElementById("teacher").value,
        subject: document.getElementById("subject").value,
        period: document.getElementById("period").value,
        resource: document.getElementById("resource").value
    };

    try {
        // إرسال البيانات كـ JSON لأن السكريبت الخاص بكِ مبرمج على استقبالها هكذا
        await fetch(scriptURL, {
            method: 'POST',
            mode: 'no-cors', 
            cache: 'no-cache',
            body: JSON.stringify(newBooking)
        });

        alert("✅ تم تنفيذ الحجز بنجاح");
        
        // تحديث البيانات فوراً
        bookings.push(newBooking);
        updateSchedule();
        renderBookings();
        e.target.reset();
        
        // إعادة جلب البيانات من الشيت للتأكيد
        setTimeout(fetchDataFromSheets, 2000); 

    } catch (error) {
        alert("حدث خطأ في المزامنة، تأكدي من الاتصال بالإنترنت");
    } finally {
        submitBtn.innerText = "💾 حفظ الحجز";
        submitBtn.disabled = false;
    }
});

// 4. عرض الحجوزات مع تفعيل خاصية الحذف
function renderBookings() {
    const container = document.getElementById("bookingsList");
    if (!container) return;
    container.innerHTML = "";
    
    if (bookings.length === 0) {
        container.innerHTML = "<p>لا توجد حجوزات مسجلة</p>";
        return;
    }

    bookings.forEach((b, i) => {
        const div = document.createElement("div");
        div.className = "card";
        div.style.borderRight = "5px solid #B0303B";
        div.style.marginBottom = "10px";
        div.style.display = "flex";
        div.style.justifyContent = "space-between";
        div.style.alignItems = "center";

        const dateVal = b.date ? new Date(b.date).toLocaleDateString('ar-EG') : '---';
        
        div.innerHTML = `
            <div>
                <strong>📅 ${dateVal}</strong> | الحصة: ${b.period} <br>
                👩‍🏫 ${b.teacher} | 📖 ${b.subject}
            </div>
            <button onclick="deleteBooking(${i})" style="background:#B0303B; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer;">❌ حذف</button>
        `;
        container.appendChild(div);
    });
}

// 5. دالة حذف الحجز
function deleteBooking(index) {
    if (confirm("هل أنتِ متأكدة من حذف هذا الحجز؟")) {
        bookings.splice(index, 1);
        updateSchedule();
        renderBookings();
        // ملاحظة: الحذف من قوقل شيت يتطلب إعداد خاص في Apps Script، حالياً سيُحذف من الواجهة.
    }
}

// 6. إدارة المعلمات
function handleTeacherAction() {
    const action = document.getElementById("teacherAction").value;
    const name = document.getElementById("teacherName").value.trim();
    if (!name) { alert("الرجاء إدخال الاسم"); return; }
    
    if (action === "add") {
        teachers.push(name);
        alert("تمت الإضافة");
    } else {
        const idx = teachers.indexOf(name);
        if (idx > -1) {
            teachers.splice(idx, 1);
            alert("تم الحذف");
        }
    }
    localStorage.setItem('savedTeachers', JSON.stringify(teachers));
    renderTeachersSimple();
    updateTeacherSelect();
    document.getElementById("teacherName").value = "";
}

function renderTeachersSimple() {
    const list = document.getElementById("teachersListSimple");
    if (list) list.innerHTML = teachers.map(t => `<p>📍 ${t}</p>`).join("");
}

function updateTeacherSelect() {
    if (teacherSelect) {
        teacherSelect.innerHTML = teachers.map(t => `<option value="${t}">${t}</option>`).join("");
    }
}

function showSection(id) {
    document.querySelectorAll(".section").forEach(sec => sec.classList.remove("active"));
    document.getElementById(id).classList.add("active");
    if (id === 'home' || id === 'table') fetchDataFromSheets();
}

function toggleMenu() {
    document.getElementById("sidebar").classList.toggle("active");
}

// تشغيل عند التحميل
window.onload = () => {
    fetchDataFromSheets();
    renderTeachersSimple();
    updateTeacherSelect();
};