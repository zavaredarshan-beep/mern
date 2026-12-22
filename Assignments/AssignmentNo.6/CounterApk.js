
let count = 0;

let display = document.getElementById("count");

function increment() {
    count++;
    updateCounter();
}

function decrement() {
    count--;
    updateCounter();
}


function reset() {
    count = 0;
    updateCounter();
}


function updateCounter() {

    display.innerHTML = count;

    if (count > 0) {
        display.style.color = "green";
    }
    else if (count < 0) {
        display.style.color = "red";
    }
    else {
        display.style.color = "black";
    }
}
