#1

CREATE DATABASE mern_web_db;
USE mern_web_db;

CREATE TABLE Department(
	department_id INT PRIMARY KEY AUTO_INCREMENT,
    department_name VARCHAR(50) UNIQUE NOT NULL,
    location VARCHAR(50) NOT NULL
);

CREATE TABLE users(
	id INT PRIMARY KEY AUTO_INCREMENT,
    first_nm VARCHAR(50) NOT NULL,
    last_nm VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(15) UNIQUE,
    city VARCHAR(50) NOT NULL ,
    role ENUM('ADMIN','STAFF') DEFAULT 'STAFF',
    is_active BOOLEAN DEFAULT TRUE,
    department_id INT ,FOREIGN KEY (department_id) REFERENCES Department(department_id),		
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

#2
INSERT INTO Department(department_name,location)VALUES('IT','pune'),('HR','Mumbai'),('Finance','Nashik')
,('Marketing','Nagpur'),('Sales','Kolhapur');

SELECT *FROM Department;

INSERT INTO users(first_nm,last_nm,email,phone,city,role,is_active,department_id) VALUES
('Rahul','Patil','rahul@gmail.com','9000000001','Pune','Admin',DEFAULT,1);

INSERT INTO users(first_nm,last_nm,email,phone,city,role,is_active,department_id) VALUES
('Priya','Sharma','priya@gmail.com','9000000002','Mumbai',DEFAULT,DEFAULT,2),
('Amit','Deshmukh','amit@gmail.com','9000000003','Pune',DEFAULT,DEFAULT,1),
('Sneha','Joshi','sneha@gmail.com','9000000004','Nashik',DEFAULT,DEFAULT,3),
('Rohan','Shinde','rohan@gmail.com','9000000005','Mumbai','Admin',DEFAULT,2),
('Neha','Pawar','neha@gmail.com','9000000006','Pune',DEFAULT,DEFAULT,1),
('Akash','Kadam','akash@gmail.com','9000000007','Nagpur',DEFAULT,DEFAULT,4),
('Pooja','Jadhav','pooja@gmail.com','9000000008','Kolhapur',DEFAULT,DEFAULT,5),
('Aditya','More','aditya@gmail.com','9000000009','Pune',DEFAULT,DEFAULT,1),
('Sakshi','Kulakarni','sakshi@gmail.com','9000000010','Mumbai','Admin',DEFAULT,2)
;

SELECT *FROM users;


#3
SELECT * FROM Department d
JOIN users u
WHERE d.department_id=u.department_id;

#4
SELECT first_nm,last_nm,email,phone 
FROM users;

#5
SELECT * FROM users 
WHERE city='Pune';

#6
SELECT *FROM users
WHERE is_active=1 AND role='STAFF' AND city='Pune';

#7
SELECT *FROM users 
WHERE city='Nashik' OR city ='Mumbai';

#8
SELECT *FROM users
ORDER BY first_nm;

#10
SELECT 	first_nm,last_nm,department_name 
FROM Department d 
JOIN users u
ON d.department_id=u.department_id;

#11
SELECT first_nm,last_nm,email
FROM Department d
JOIN users u
ON d.department_id=u.department_id
WHERE department_name='IT';

#12
SELECT first_nm,last_nm,location
FROM Department d
JOIN users u
ON d.department_id=u.department_id
WHERE location='Mumbai';

#13
SELECT first_nm,last_nm,department_name
FROM Department d
JOIN users u
ON d.department_id=u.department_id
WHERE role='Admin';

#14
SELECT first_nm,last_nm,city,department_name
FROM Department d
JOIN users u
WHERE d.department_id=u.department_id AND city='Pune';

#15
SELECT *FROM Department d
JOIN users u
ON d.department_id=u.department_id
ORDER BY department_name;