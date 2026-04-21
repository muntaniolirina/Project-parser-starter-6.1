// @todo: напишите здесь код парсера

function parsePage() {
    const meta = collectMetaData();
    const product = collectProductData();
    const suggested = collectSuggestedData();
    const reviews = collectReviewsData();
    return {
        meta,
        product,
        suggested,
        reviews
    };
}

window.parsePage = parsePage;


function collectMetaData() {
    
    // получаем язык страницы
    const lang = document.documentElement.getAttribute('lang').trim(); //'en'

    // получаем заголовок страницы
    // дополнительно проверяем условие: есть ли в строке символ '—'
    const title = document.title.includes('—') ? 
        document.title.split('—')[0].trim() :
        document.title.trim();  // 'About Vite'

    // получаем элемент meta name=keywords
    let keyWords = [];
    const metaTagKeywords = document.querySelector('meta[name="keywords"]');

    if (!metaTagKeywords) {
        console.warn('Meta tag keywords not found'); // keyWords остаётся пустым массивом — это безопасно
    } else {
        const content = metaTagKeywords.getAttribute('content'); // получаем контент с ключевыми словами
        keyWords = content.split(',').map( word => word.trim());
        // разбиваем строку по ',' преобразуем в массив, удаляем пробелы 
    }
    
    

    // получаем мета-тег с описанием
    const metaTagDescription = document.querySelector('meta[name="description"]'); 
    const description = metaTagDescription ? metaTagDescription.content : ''; // описание из мета-тега
    // + проверка на существание

    const opengraphTags = document.querySelectorAll('meta[property]');
    
    // получили все элементы с property="og:"
    const opengraphObject = {};  //создаем пустой объект
    if (opengraphTags.length === 0) { // проверяем если объект пустой, т.е нет тегов og:
        console.warn('Meta tags opengraph not found')
    } else { // если теги есть
        opengraphTags.forEach( (tag) => { //перебираем каждый тег
            const property = tag.getAttribute('property').split(':');
            if (property[0] === 'og') {
                const key = property[1]; // Получаем часть после 'og:'
                const value = tag.content; // Получаем содержимое атрибута content
                
                if (key === 'title') { // Добавляем специальную обработку для title
                    opengraphObject[key] = value.split('—')[0].trim(); // Добавляем в объект; если это title, то разобьем строку по тире и возьмем 1ую часть
                } else {
                    opengraphObject[key] = value;
                }
            }
        });
    };
    
    
    return {
        title: title,
        language: lang,
        keywords: keyWords,
        description: description,
        opengraph: opengraphObject,
    };
};


// CARD
function collectProductData() {
// 1 идентификатор товара   id
    const product = document.querySelector('section.product');
    const productId = product?.dataset.id || ''; // получим id без префикса 'data-'
    // дополнительно проверяем найден ли такой элемент с помощью ?. - если нет то пустая строка
// 2 Массив фотографий   images [ {preview: , full: , alt: } ]
    // Главное изображение
    const mainImageActive = document.querySelector('figure img'); // изображение которое выбрано по умолчанию
    const mainImageSrc = mainImageActive?.src || ''; // ссылка на полное изображение
    const mainAltText = mainImageActive?.alt || ''; // alt текст 
    const mainThumbnailSrc = mainImageActive?.currentSrc || mainImageSrc; // миниатюра (может совпадать с полным изображением)

    // создаем массив и сразу помещаем туда главное изображение, так оно будет на 1й позиции
    const photoArray = [];

    // Остальные изображения
    const images = document.querySelectorAll('nav button img'); // все остальные изображения в nav

    images.forEach( image => {
        const imageSrc = image.dataset.src; // ссылка на полное изображение из data-src
        const imageThumbnailSrc = image.src; // ссылка на миниатюру
        const imageAltText = image.alt // alt текст

        // Проверяем, есть ли уже элемент с таким full в массиве
        const isDuplicate = photoArray.some(photo => photo.full === imageSrc);
        
        if (!isDuplicate) {
            photoArray.push({
                preview: imageThumbnailSrc,
                full: imageSrc,
                alt: imageAltText
            })
        };
    });

// 3 статус лайка    isLiked: false (or true)
    const likeButton = document.querySelector('figure button');
    const isLiked = likeButton.classList.contains('active'); // true или false

// 4 Название товара - текст h1    name
    const productName = document.querySelector('h1').textContent.trim();

// 5 Массивы бирок, категорий и скидок.  tags: {category: [], discount: [], label: []}  // red - discount; green - category; blue - label
    // Инициализируем массивы
    const tags = {
        category: [],
        discount: [],
        label: []
    };     

    // получаем контейнер с тегами
    const tagContainer = document.querySelector('.tags');
    if (!tagContainer) { // проверяем существует ли контейнер
        console.log('Теги не найдены');
    } else { // получаем все элементы span c тегами
        const tagElements = tagContainer.querySelectorAll('.tags span');

        tagElements.forEach( tag => { // перебираем каждый тег
            const text = tag.textContent.trim();  // берем текст

            if (tag.classList.contains('green')) {
                tags.category.push(text);
            } else if (tag.classList.contains('blue')) {
                tags.label.push(text);
            } else if (tag.classList.contains('red')) {
                tags.discount.push(text);
            }
        }); 
    };

//6 цена товара с  учетом скидки
    const price = document.querySelector('div.price'); 
    //элемент с ценами
    const priceWithDiscountText = price.textContent.trim().split('\n')[0].trim(); // извлекаем весь текст, разбиваем строку по переносам,берем 1ую часть[0] -> Р50 
    const priceWithDiscount = Number(priceWithDiscountText.replace('₽', '')); //преобразуем строку в число и убираем ₽

// 7 цена товара без скидки
    const fullPriceText = price.querySelector('span').textContent.trim(); // Р80
    const fullPrice = Number(fullPriceText.replace('₽', '')); // преорбразуем строку в число и убираем ₽

//8 размер скидки
    const totalDiscount = fullPrice - priceWithDiscount; // всегда число
    // проверяем есть ли скидка, если да то считаем ее, если нет то скидка = 0%

    //посчитаем процент скидки
    const discountCount = ((totalDiscount / fullPrice) * 100).toFixed(2); // -> '37.50'
    const discountPercent = `${discountCount}%`; // -> '37.50%' всегда строка, даже если 0


// 9 Валюта
    // элемент с ценой найден в пункте 6 price
    const textContent = price.textContent.trim();

    const currencyCode = getCurrencyCode(textContent); // через функцию проверки валюты

// 10 Свойства товара   // объект { ключи - строки слева, значения - строки справа}
    const propertiesList = document.querySelectorAll('.properties li');

    const properties = {};
    for (let property of propertiesList) { // проходим по каждому li
        const propertyText = property.textContent.trim().split('\n'); // извлекаем текст из li, разделяем строки по переносу
        properties[propertyText[0]] = propertyText[1].trim(); // добавляем ключ (первая строка) и значение (вторая строка) в properties
    }

// 11 Полное описание
    // Находим контейнер с описанием
    const descriptionContainer = document.querySelector('.description');
   
    // получаем html всей секции
    let fullHTML = descriptionContainer.innerHTML;
    // убираем все атрибуты из тегов
    fullHTML = fullHTML.replace(/<([^>]*)\s+[^>]+>/g, '<$1>');
    // Что делает эта замена:
    // - \s+ — находит любые пробельные символы;
    // - ([^>]) — захватывает любой символ, кроме '>';
    // - > — закрывающая часть тега.
    // В итоге все атрибуты (class="...", id="..." и т. п.) удаляются.
    const cleanDescription = fullHTML.trim();

    return {
        id: productId,
        name: productName,
        isLiked: isLiked,
        tags: tags,
        price: priceWithDiscount,
        oldPrice: fullPrice,
        discount: totalDiscount,
        discountPercent: discountPercent,
        currency: currencyCode,
        properties: properties,
        description: cleanDescription,
        images: photoArray
    };
};

function collectSuggestedData() {
    const suggestedProducts = [];
    const suggestedElements = document.querySelectorAll('.suggested .container .items article');

    suggestedElements.forEach(element => {
        // Получаем данные из текущего элемента
        const img = element.querySelector('img');
        const name = element.querySelector('h3')?.textContent.trim() || '';
        //Если возвращает null или undefined, то выполнение цепочки прекращается и возвращается undefined. - В противном случае, происходит обращение к свойству textContent, затем вызывается метод trim(), и результат используется в выражении.
        const description = element.querySelector('p')?.textContent.trim() || '';
        const priceElement = element.querySelector('b');
        let price = 0;
        let currency = '';

        // определяем код валюты
        
        if (priceElement) {
            const priceText = priceElement.textContent.trim();
            currency = getCurrencyCode(priceText); //через функцию проверки валюты
            price = priceText.replace(/[^0-9.]/g, ''); // Удаляем всё, кроме цифр
        }
        
        // Создаём объект с данными текущего товара
        const product = {
            name,
            description,
            image: img ? img.src : '',
            price,
            currency
        };
        // Добавляем объект в массив
        suggestedProducts.push(product);
    });
    return suggestedProducts;
};

// Массив обзоров
function collectReviewsData() {
    const reviewData = [];
    const reviewCards = document.querySelectorAll('.reviews .container .items article');

    reviewCards.forEach(card => {
        const raitings = card.querySelector('.rating');
        const reviewTitle = card.querySelector('.title')?.textContent.trim() || '';
        const reviewDescription = card.querySelector('p')?.textContent.trim() || '';
        const authorCard = card.querySelector('.author');
        const reviewDate = authorCard.querySelector('i')?.textContent.trim() || '';

        //получаем рейтинг, перебираем все span внутри .raiting
        let rate = 0;
        if (raitings) { 
            const raitingSpans = raitings.querySelectorAll('span');
            raitingSpans.forEach(span => {
                if (span.classList.contains('filled')) {
                    rate += 1; // если содержит, увеличиваем rate
                };
            });
        }
        

        //автор
        let author = {};
        const authorAvatarElement = authorCard.querySelector('.author img');
        author.avatar = authorAvatarElement ? authorAvatarElement.src : '';
        author.name = authorCard.querySelector('.author span').textContent.trim();
        

        //дата форматируем
        const formatedDate = reviewDate.replace(/\//g, '.');

        // собираем все данные в объект
        const review = {
            rating: rate,
            author: author,
            title: reviewTitle,
            description: reviewDescription,
            date: formatedDate
        }
        reviewData.push(review);
    });
    
    return reviewData;
};

//доп функция проверки валюты
function getCurrencyCode(text) {
    const currencySymbols = {
        '$': 'USD',
        '€': 'EUR',
        '₽': 'RUB'
    };
    return currencySymbols[text[0]];
}
