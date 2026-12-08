// This queue is dafe and made just for our tokens saving
const q = {
    arr: [], // {value, type}
    init: function (arr) {
        this.arr = arr;
    },
    eat: function (foods){
        for(let food of foods) {
            if (this.peek_queue().value === food) {
                this.dequeue();
            }
        }
    },
    eatOrErr: function (food) {
        if(this.dequeue().value === food){
            return true;
        }
        throw {"message": "could not eat "+ food};
    },
    enqueue: function (elem) {
        this.arr.push(elem);
    },
    dequeue: function () {
        if(this.arr.length === 0) {
            throw {
                "message": "undeflow!!!!!!!"
            };
        }
        return this.arr.shift();
    },
    peek_queue: function () {
        return this.arr[0];
    },
};

module.exports = q;