const fs = require('fs')

const loadInfo = () => {
  try {
    const dataJson = fs.readFileSync('data10.json').toString()
    return JSON.parse(dataJson)
  } catch {
    return []
  }
}

const savealldata = (allData) => {
  fs.writeFileSync('data10.json', JSON.stringify(allData))
}

const addPerson = (id, fname, lname, age, city) => {
  const allData = loadInfo()
  const duplicatedData = allData.filter((obj) => {
    return obj.id === id
  })

  if (duplicatedData.length !== 0) {
    console.log('ERROR: DUPLICATED ID')
  } else if (allData.length >= 10) {
    console.log('ERROR: ONLY 10 PEOPLE ALLOWED')
  } else {
    allData.push({ id, fname, lname, age, city })
    savealldata(allData)
    console.log('Person added successfully')
  }
}

const listData = () => {
  const allData = loadInfo()
  allData.forEach((obj) => {
    console.log(obj)
  })
}

const readData = (id) => {
  const allData = loadInfo()
  const itemNeeded = allData.find((obj) => {
    return obj.id === id
  })
  if (itemNeeded) {
    console.log(itemNeeded)
  } else {
    console.log('ID NOT FOUND')
  }
}

const deleteData = (id) => {
  const allData = loadInfo()
  const dataTokeep = allData.filter((obj) => {
    return obj.id !== id
  })
  if (dataTokeep.length === allData.length) {
    console.log('ID NOT FOUND')
  } else {
    savealldata(dataTokeep)
    console.log('Person deleted successfully')
  }
}

const deleteAll = () => {
  savealldata([])
  console.log('All people deleted successfully')
}

const listNames = () => {
  const allData = loadInfo()
  allData.forEach((obj) => {
    console.log(obj.fname + ' ' + obj.lname + ' - ' + obj.city)
  })
}

module.exports = {
  addPerson,
  listData,
  readData,
  deleteData,
  deleteAll,
  listNames
}
