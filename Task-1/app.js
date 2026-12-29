const yargs = require('yargs')
const data10 = require('./data10')

yargs.command({
  command: 'add',
  describe: 'Add a person',
  builder: {
    id: { demandOption: true, type: 'string' },
    fname: { demandOption: true, type: 'string' },
    lname: { demandOption: true, type: 'string' },
    age: { demandOption: true, type: 'number' },
    city: { demandOption: true, type: 'string' }
  },
  handler: (x) => {
    data10.addPerson(x.id, x.fname, x.lname, x.age, x.city)
  }
})

yargs.command({
  command: 'list',
  describe: 'Show all people',
  handler: () => { data10.listData() }
})

yargs.command({
  command: 'read',
  describe: 'Show one person',
  builder: {
    id: { demandOption: true, type: 'string' }
  },
  handler: (x) => { data10.readData(x.id) }
})

yargs.command({
  command: 'delete',
  describe: 'Delete one person',
  builder: {
    id: { demandOption: true, type: 'string' }
  },
  handler: (x) => { data10.deleteData(x.id) }
})

yargs.command({
  command: 'delete-all',
  describe: 'Delete all people',
  handler: () => { data10.deleteAll() }
})

yargs.command({
  command: 'names',
  describe: 'Show full names and cities',
  handler: () => { data10.listNames() }
})

yargs.parse()
