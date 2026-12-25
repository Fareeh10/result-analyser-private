const express = require('express');
const fileUpload = require('express-fileupload');
const indexRoutes = require('./routes/index');
const facultyRoutes = require('./routes/faculty');  
const adminRoutes = require('./routes/admin');
const path = require('path'); //imp
const session = require('express-session');
const { connect } = require('./config/connection');
const { engine } = require("express-handlebars");

connect();

const app = express();

app.engine('hbs', engine({
  extname: '.hbs',
  defaultLayout: 'layout',  
  layoutsDir: path.join(__dirname, 'views/layouts'),
  partialsDir: path.join(__dirname, 'views/partials')
}));

app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public'))); //For every request, check the public folder first and, if the requested file exists there, send it directly to the browse
app.use(fileUpload());

app.use(session({
  secret: 'ktu-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 2 * 60 * 60 * 1000 
  }
}));

app.use(express.json());          // REQUIRED
app.use(express.urlencoded({ extended: true })); // optional but good

app.use("/", indexRoutes);
app.use("/faculty", facultyRoutes);
app.use("/admin", adminRoutes);

// const PORT = process.env.PORT || 5000;

// app.listen(PORT, () => {

//     console.log(`Server running on ${PORT}`);

// });

const PORT = 3004; 
const HOST = '0.0.0.0'; // important for network access 

const os = require('os');
app.listen(PORT, HOST, () => { 
  // find local IPv4 addresses 
  const interfaces = os.networkInterfaces(); 
  for (const name of Object.keys(interfaces)) 
  { 
      for (const iface of interfaces[name]) 
      { 
          if (iface.family === 'IPv4' && !iface.internal) { 
            console.log(`Server available at http://${iface.address}:${PORT}`); 
          } 
      } 
  } 
});