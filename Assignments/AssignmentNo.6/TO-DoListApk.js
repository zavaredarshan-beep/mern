
let total = 0;
let completed = 0;

function addTask() {

    let input = document.getElementById("taskInput");

    let task = input.value.trim();

    // Prevent empty task
    if (task === "") {
        alert("Please enter a task!");
        return;
    }

    // Create list item
    let li = document.createElement("li");

    // Create checkbox
    let checkbox = document.createElement("input");
    checkbox.type = "checkbox";

    // Create task text
    let span = document.createElement("span");
    span.innerText = task;

    // Checkbox event
    checkbox.onchange = function() {

        span.classList.toggle("completed");

        if (checkbox.checked) {
            completed++;
        }
        else {
            completed--;
        }

        updateCount();
    };

    // Create delete button
    let btn = document.createElement("button");
    btn.innerText = "Delete";
    btn.className = "delete";

    btn.onclick = function() {

        if (checkbox.checked) {
            completed--;
        }

        li.remove();

        total--;

        updateCount();
    };

    // Add elements to list
    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(btn);

    document.getElementById("taskList").appendChild(li);

    total++;

    updateCount();

    // Clear input
    input.value = "";
}

// Update task counts
function updateCount() {

    document.getElementById("total").innerText = total;

    document.getElementById("completed").innerText = completed;
}
