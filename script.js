
/* =====================================
   MEKI KATOLIKII HIGH SCHOOL
   Main JavaScript
===================================== */

document.addEventListener("DOMContentLoaded", function () {

    // Smooth navigation
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {

        link.addEventListener("click", function (event) {

            const targetId = this.getAttribute("href");

            if (targetId && targetId !== "#") {

                const target = document.querySelector(targetId);

                if (target) {
                    event.preventDefault();

                    target.scrollIntoView({
                        behavior: "smooth"
                    });
                }
            }
        });

    });

    // Welcome message
    console.log(
        "Welcome to Meki Katolikii High School Digital Platform!"
    );

    // Current year in footer
    const footer = document.querySelector(".footer");

    if (footer) {
        const copyright = footer.querySelector("p:last-child");

        if (copyright) {
            copyright.textContent =
                "© " + new Date().getFullYear() +
                " Meki Katolikii High School. All Rights Reserved.";
        }
    }

});
