
/* =====================================
   MEKI KATOLIKII HIGH SCHOOL
   Main JavaScript
===================================== */

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // 1. SMOOTH NAVIGATION
    // =====================================

    document.querySelectorAll('a[href^="#"]').forEach(function (link) {

        link.addEventListener("click", function (event) {

            const targetId = this.getAttribute("href");

            if (!targetId || targetId === "#") return;

            const target = document.querySelector(targetId);

            if (target) {
                event.preventDefault();

                target.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

        });

    });


    // =====================================
    // 2. MOBILE NAVIGATION
    // =====================================

    const menuToggle = document.querySelector(".menu-toggle");
    const navbar = document.querySelector(".navbar");

    if (menuToggle && navbar) {

        menuToggle.addEventListener("click", function () {

            navbar.classList.toggle("active");

            const isOpen = navbar.classList.contains("active");

            menuToggle.setAttribute("aria-expanded", isOpen);

        });

        navbar.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", function () {
                navbar.classList.remove("active");
                menuToggle.setAttribute("aria-expanded", "false");
            });

        });

    }


    // =====================================
    // 3. CURRENT YEAR IN FOOTER
    // =====================================

    const footer = document.querySelector(".footer");

    if (footer) {

        const copyright = footer.querySelector("p:last-child");

        if (copyright) {

            copyright.textContent =
                "© " + new Date().getFullYear() +
                " Meki Katolikii High School. All Rights Reserved.";

        }

    }


    // =====================================
    // 4. ACTIVE NAVIGATION LINK
    // =====================================

    const sections = document.querySelectorAll("section[id]");
    const navLinks = document.querySelectorAll(".navbar a[href^='#']");

    function updateActiveLink() {

        let currentSection = "";

        sections.forEach(function (section) {

            const sectionTop = section.offsetTop - 150;

            if (window.scrollY >= sectionTop) {
                currentSection = section.getAttribute("id");
            }

        });

        navLinks.forEach(function (link) {

            link.classList.remove("active");

            if (link.getAttribute("href") === "#" + currentSection) {
                link.classList.add("active");
            }

        });

    }

    window.addEventListener("scroll", updateActiveLink);


    // =====================================
    // 5. BACK TO TOP
    // =====================================

    const backToTop = document.querySelector("#backToTop");

    if (backToTop) {

        window.addEventListener("scroll", function () {

            backToTop.style.display =
                window.scrollY > 400 ? "block" : "none";

        });

        backToTop.addEventListener("click", function () {

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

    }


    // =====================================
    // 6. WELCOME MESSAGE
    // =====================================

    console.log(
        "Welcome to Meki Katolikii High School Digital Platform!"
    );

});
