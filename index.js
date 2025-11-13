const { Builder, By } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const fs = require('fs');

async function example() {

  const chromeOptions = new chrome.Options();
  chromeOptions.addArguments("--disable-search-engine-choice-screen");
    chromeOptions.addArguments('--window-size=1920,1080')


  let driver = await new Builder().forBrowser('chrome').setChromeOptions(chromeOptions).build();

  try {
    await driver.get('https://www.icaib.org/colegio/guia-colegial/');

    await driver.sleep(2000);

    const botonCookies = await driver.findElement(By.css('.cky-btn.cky-btn-accept'));
    await botonCookies.click();
    console.log('Click en botón de cookies realizado');

    await driver.sleep(1000);

    const campoNombre = await driver.findElement(By.id('field_nombre'));
    await campoNombre.sendKeys('e');

    const campoApellido1 = await driver.findElement(By.id('field_apellido1'));
    await campoApellido1.sendKeys('a');

    const campoApellido2 = await driver.findElement(By.id('field_apellido2'));
    await campoApellido2.sendKeys('a');

    console.log('Campos llenados correctamente');

    const botonSubmit = await driver.findElement(By.css('.frm_button_submit.frm_final_submit'));
    await botonSubmit.click();

    console.log('Click en el botón de búsqueda realizado');

    await driver.sleep(3000);

    const abogadosEjercientes = [];

    const tabla = await driver.findElement(By.id('myTable'));
    
    const filas = await tabla.findElements(By.css('tbody tr'));
    
    console.log(`Se encontraron ${filas.length} filas en la tabla`);

    let procesados = 0;

    for (let i = 0; i < filas.length; i++) {
      if (procesados >= 5) {
        console.log('\nSe alcanzó el límite de 5 abogados procesados. Deteniendo el bucle...');
        break;
      }

      const tablaActual = await driver.findElement(By.id('myTable'));
      const filasActuales = await tablaActual.findElements(By.css('tbody tr'));
      const fila = filasActuales[i];

      const celdas = await fila.findElements(By.css('td'));
      
      let esEjerciente = false;

      for (let celda of celdas) {
        const texto = await celda.getText();
        const textoLimpio = texto.replace(/\s+/g, ' ').trim();

        if (textoLimpio === 'Ejerciente' && !textoLimpio.includes('No')) {
          esEjerciente = true;
          break;
        }
      }

      if (esEjerciente) {
        await driver.executeScript("arguments[0].style.backgroundColor = 'red';", fila);
        console.log(`\nProcesando fila ${i + 1} (Ejerciente)`);

        const infoCeldas = [];
        for (let celda of celdas) {
          const texto = await celda.getText();
          infoCeldas.push(texto.trim());
        }

        const abogado = {
          nombre: infoCeldas[0] || '',
          apellido: infoCeldas[1] || '',
          numeroColegiado: infoCeldas[2] || '',
          estado: infoCeldas[3] || '',
          fechaIncorporacion: infoCeldas[4] || '',
          direccion: '',
          poblacion: '',
          provincia: '',
          telefono: '',
          movil: '',
          correoElectronico: ''
        };

        try {
          const botonContacto = await fila.findElement(By.css('button[type="submit"]'));
          await botonContacto.click();
          console.log(`Click en botón Contacto de la fila ${i + 1}`);

          await driver.sleep(2000);

          try {
            const tdInfo = await driver.findElement(By.css('tr td[style*="width:50%"]'));
            const textoCompleto = await tdInfo.getText();
            
            console.log('Texto completo extraído:', textoCompleto);

            const lineas = textoCompleto.split('\n');
            
            for (let linea of lineas) {
              linea = linea.trim();
              
              if (linea.startsWith('Dirección:')) {
                abogado.direccion = linea.replace('Dirección:', '').trim();
              } else if (linea.startsWith('Población:')) {
                abogado.poblacion = linea.replace('Población:', '').trim();
              } else if (linea.startsWith('Provincia:')) {
                abogado.provincia = linea.replace('Provincia:', '').trim();
              } else if (linea.startsWith('Teléfono:')) {
                abogado.telefono = linea.replace('Teléfono:', '').trim();
              } else if (linea.startsWith('Móvil:')) {
                abogado.movil = linea.replace('Móvil:', '').trim();
              } else if (linea.startsWith('Correo electrónico:')) {
                abogado.correoElectronico = linea.replace('Correo electrónico:', '').trim();
              }
            }

            console.log('Información de contacto extraída:', {
              direccion: abogado.direccion,
              poblacion: abogado.poblacion,
              provincia: abogado.provincia,
              telefono: abogado.telefono,
              movil: abogado.movil,
              correoElectronico: abogado.correoElectronico
            });

          } catch (error) {
            console.log('Error extrayendo información de contacto:', error.message);
          }

          await driver.navigate().back();
          console.log('Volviendo a la página de resultados...');
          await driver.sleep(2000);

        } catch (error) {
          console.log(`Error al hacer click en Contacto de la fila ${i + 1}:`, error.message);
        }

        abogadosEjercientes.push(abogado);
        procesados++;
        console.log(`Abogado ${procesados} agregado al listado`);
      }
    }

    console.log(`\nTotal de abogados ejercientes encontrados: ${abogadosEjercientes.length}`);

    const jsonData = JSON.stringify(abogadosEjercientes, null, 2);
    fs.writeFileSync('abogados_ejercientes.json', jsonData, 'utf8');
    console.log('\nDatos guardados en abogados_ejercientes.json');

    console.log('\nResumen de datos extraídos:');
    abogadosEjercientes.forEach((abogado, index) => {
      console.log(`\n${index + 1}. ${abogado.nombre} ${abogado.apellido}`);
      console.log(`   Colegiado: ${abogado.numeroColegiado}`);
      console.log(`   Email: ${abogado.correoElectronico}`);
      console.log(`   Teléfono: ${abogado.telefono}`);
      console.log(`   Dirección: ${abogado.direccion}`);
    });

    await driver.sleep(5000);

  } catch (error) {
    console.error('Error:', error);
  } finally {
  }

}

example();